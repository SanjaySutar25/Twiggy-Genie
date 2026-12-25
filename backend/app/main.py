
"""FastAPI app: auth, profile, REST tool access, chat stream and MCP mount."""

import json
import secrets
import logging
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, StreamingResponse
from pydantic import BaseModel, Field, field_validator
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from . import config, tools
from .agent.graph import chat
from .db import session_scope
from .guardrails import normalize_allergens, normalize_diet
from .mcp_server import BearerAuth, build_mcp
from .models import ChatSession, User
from .security import (
    create_token,
    hash_password,
    user_id_from_header,
    verify_password,
)
from .seed import seed
from .services.errors import DomainError


logger = logging.getLogger("genie")


class Profile(BaseModel):
    name: str = Field("", max_length=100)
    diet: str
    allergens: list[str] = []
    city: str | None = Field(None, max_length=50)
    address: str = Field("", max_length=300)
    lat: float | None = Field(None, ge=-90, le=90)
    lng: float | None = Field(None, ge=-180, le=180)
    budget: int | None = Field(None, gt=0)

    _diet = field_validator("diet")(
        classmethod(lambda cls, v: normalize_diet(v))
    )
    _allergens = field_validator("allergens")(
        classmethod(lambda cls, v: normalize_allergens(v))
    )
    _city = field_validator("city")(
        classmethod(lambda cls, v: v.strip().title() if v else None)
    )


class Credentials(BaseModel):
    email: str = Field(
        pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$",
        max_length=200,
    )
    password: str = Field(min_length=8, max_length=72)


class Register(Credentials):
    profile: Profile


class ChatIn(BaseModel):
    message: str = Field(min_length=1, max_length=2000)
    session_id: str | None = None


def current_user(authorization: str | None = Header(None)) -> int:
    user_id = user_id_from_header(authorization)

    with session_scope() as db:
        if user_id is None or not db.get(User, user_id):
            raise HTTPException(
                401,
                "Invalid or missing token",
                {"WWW-Authenticate": "Bearer"},
            )

    return user_id


def issue(user_id: int) -> dict:
    token = create_token(user_id)

    return {
        "access_token": token,
        "token": token,
        "token_type": "bearer",
        "user_id": user_id,
    }


def new_user(email: str, password: str, profile: Profile) -> int:
    try:
        with session_scope() as db:
            user = User(
                email=email.lower(),
                password_hash=hash_password(password),
                **profile.model_dump(),
            )
            db.add(user)
            db.flush()
            return user.id

    except IntegrityError:
        raise HTTPException(409, "Email already registered")


def profile_of(user_id: int) -> dict:
    with session_scope() as db:
        user = db.get(User, user_id)

        if not user:
            raise HTTPException(404, "User not found")

        return {
            "email": user.email,
            **{
                field: getattr(user, field)
                for field in Profile.model_fields
            },
        }


def create_app() -> FastAPI:
    # Create a fresh MCP server for this application.
    mcp = build_mcp()
    mcp_app = mcp.streamable_http_app()

    @asynccontextmanager
    async def lifespan(_app):
        logger.info("STARTUP: Seed starting")

        try:
            seed()
            logger.info("STARTUP: Seed completed")

        except Exception:
            logger.exception("STARTUP ERROR: Seed failed")
            raise

        logger.info("STARTUP: MCP starting")

        try:
            async with mcp.session_manager.run():
                logger.info("STARTUP: MCP ready")
                yield

        except Exception:
            logger.exception("STARTUP ERROR: MCP failed")
            raise

        finally:
            logger.info("SHUTDOWN: Application stopping")

    app = FastAPI(
        title="Twiggy Genie",
        lifespan=lifespan,
    )

    @app.exception_handler(DomainError)
    def domain_error(_request, exc: DomainError):
        status = {
            "NOT_FOUND": 404,
            "UNAUTHORIZED": 401,
            "BAD_ARGUMENTS": 422,
        }.get(exc.code, 409)

        return JSONResponse(exc.to_dict(), status)

    @app.get("/")
    def health_check():
        return {
            "status": "ok",
            "service": "Twiggy Genie API",
        }

    @app.get("/health")
    def health():
        return {"status": "healthy"}

    @app.post("/api/auth/register", status_code=201)
    def register(body: Register):
        user_id = new_user(
            body.email,
            body.password,
            body.profile,
        )
        return issue(user_id)

    @app.post("/api/auth/login")
    def login(body: Credentials):
        with session_scope() as db:
            user = db.scalar(
                select(User).where(
                    User.email == body.email.lower()
                )
            )

            if not user or not verify_password(
                body.password,
                user.password_hash,
            ):
                raise HTTPException(
                    401,
                    "Wrong email or password",
                )

            return issue(user.id)

    @app.get("/api/profile")
    def get_profile(user_id: int = Depends(current_user)):
        return profile_of(user_id)

    @app.put("/api/profile")
    def put_profile(
        body: Profile,
        user_id: int = Depends(current_user),
    ):
        with session_scope() as db:
            user = db.get(User, user_id)

            if not user:
                raise HTTPException(404, "User not found")

            for field, value in body.model_dump().items():
                setattr(user, field, value)

        return profile_of(user_id)

    @app.post("/api/eval/token")
    def eval_token(
        body: dict,
        x_eval_secret: str | None = Header(None),
    ):
        """Accepts a profile directly or nested under 'profile'."""

        if not config.EVAL_ENABLED:
            raise HTTPException(404)

        if config.EVAL_SECRET and not secrets.compare_digest(
            x_eval_secret or "",
            config.EVAL_SECRET,
        ):
            raise HTTPException(401, "Wrong eval secret")

        try:
            profile = Profile.model_validate(
                body.get("profile", body)
            )
        except ValueError as exc:
            raise HTTPException(422, str(exc))

        email = f"eval-{secrets.token_hex(8)}@eval.local"

        return issue(
            new_user(
                email,
                secrets.token_urlsafe(24),
                profile,
            )
        )

    @app.post("/api/tools/{name}")
    def run_tool(
        name: str,
        args: dict,
        user_id: int = Depends(current_user),
    ):
        """REST access to the same eight tools used by the web UI."""

        if name not in tools.TOOLS:
            raise HTTPException(404, "Unknown tool")

        return tools.call(user_id, name, args)

    @app.post("/api/chat/stream")
    def chat_stream(
        body: ChatIn,
        user_id: int = Depends(current_user),
    ):
        if body.session_id:
            with session_scope() as db:
                session = db.get(
                    ChatSession,
                    body.session_id,
                )

                if not session or session.user_id != user_id:
                    raise HTTPException(
                        404,
                        "No such chat session",
                    )

        def events():
            try:
                for event in chat(
                    user_id,
                    body.session_id,
                    body.message,
                ):
                    yield f"data: {json.dumps(event)}\n\n"

            except Exception:
                logger.exception("Chat failed")

                yield (
                    'data: {"type": "error", '
                    '"message": "Genie hit an error. Try again."}\n\n'
                )

        return StreamingResponse(
            events(),
            media_type="text/event-stream",
        )

    # Keep the MCP mount and middleware.
    app.mount("/", mcp_app)

    app.add_middleware(BearerAuth)

    app.add_middleware(
        CORSMiddleware,
        allow_origins=config.CORS_ORIGINS,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    return app


app = create_app()
