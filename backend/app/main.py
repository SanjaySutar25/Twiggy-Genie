
"""FastAPI app: auth, profile, REST tool access, chat stream and MCP mount."""

import json
import logging
import secrets
import threading
import time
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, File, Header, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, StreamingResponse
from pydantic import BaseModel, Field, field_validator
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError, OperationalError, ProgrammingError, TimeoutError as SATimeoutError

from . import config, tools
from .agent.graph import chat
from .db import check_database, engine, session_scope
from .guardrails import normalize_allergens, normalize_diet
from .mcp_server import BearerAuth, build_mcp
from .models import ChatSession, User, UserProfile
from .security import (
    create_token,
    hash_password,
    user_id_from_header,
    verify_password,
)
from .seed import ensure_schema, seed
from .services import storage
from .services.errors import DomainError
from .services.profiles import ensure_default_profile, sync_default_profile_from_user
from .services.storage import StorageError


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
            # Atomically create exactly ONE default "Self" profile in the same transaction.
            ensure_default_profile(db, user)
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

    def _run_background_schema(app_state) -> None:
        app_state.schema_status = "running"
        t0 = time.perf_counter()
        logger.info("STARTUP: Background schema check starting")
        try:
            ensure_schema()
            app_state.schema_status = "ready"
            logger.info(
                "STARTUP: Background schema check finished in %.0fms",
                (time.perf_counter() - t0) * 1000,
            )
        except Exception:
            app_state.schema_status = "error"
            logger.exception("STARTUP ERROR: Background schema check failed")

    def _run_background_seed(app_state) -> None:
        app_state.schema_status = "running"
        app_state.seed_status = "running"
        t0 = time.perf_counter()
        logger.info("STARTUP: Background seed starting")
        try:
            restaurants, dishes = seed()
            app_state.schema_status = "ready"
            app_state.seed_status = "ready"
            app_state.data_ready = restaurants > 0 and dishes > 0
            logger.info(
                "STARTUP: Background seed finished in %.0fms (restaurants=%d, dishes=%d)",
                (time.perf_counter() - t0) * 1000,
                restaurants,
                dishes,
            )
        except Exception:
            if app_state.schema_status == "running":
                app_state.schema_status = "error"
            app_state.seed_status = "error"
            logger.exception("STARTUP ERROR: Background seed failed")

    @asynccontextmanager
    async def lifespan(app_instance: FastAPI):
        t_start = time.perf_counter()
        app_instance.state.app_ready = False
        app_instance.state.data_ready = False
        app_instance.state.schema_status = "disabled"
        app_instance.state.seed_status = "disabled"

        logger.info("STARTUP: Initializing MCP session manager")
        try:
            async with mcp.session_manager.run():
                app_instance.state.app_ready = True
                if config.AUTO_SEED:
                    logger.info("STARTUP: AUTO_SEED enabled; starting seed in background thread")
                    threading.Thread(
                        target=_run_background_seed,
                        args=(app_instance.state,),
                        name="twiggy-seed",
                        daemon=True,
                    ).start()
                elif config.AUTO_CREATE_TABLES:
                    logger.info(
                        "STARTUP: AUTO_CREATE_TABLES enabled; ensuring missing tables "
                        "in background thread (no dataset seeding)"
                    )
                    threading.Thread(
                        target=_run_background_schema,
                        args=(app_instance.state,),
                        name="twiggy-schema",
                        daemon=True,
                    ).start()
                else:
                    logger.info(
                        "STARTUP: Skipping automatic schema/seed on boot "
                        "(run `python -m app.seed --schema-only` or `python -m app.seed`)"
                    )
                logger.info(
                    "STARTUP: App ready to accept connections in %.0fms",
                    (time.perf_counter() - t_start) * 1000,
                )
                yield
        except Exception:
            logger.exception("STARTUP ERROR: MCP failed")
            raise
        finally:
            app_instance.state.app_ready = False
            logger.info("SHUTDOWN: Application stopping")

    app = FastAPI(
        title="Twiggy Genie",
        lifespan=lifespan,
    )
    app.state.app_ready = False
    app.state.data_ready = False
    app.state.schema_status = "disabled"
    app.state.seed_status = "disabled"

    def require_data(request: Request) -> None:
        """Fail fast with 503 if the DB or required dataset is unavailable."""
        if getattr(request.app.state, "data_ready", False):
            return
        status = check_database()
        if not status["database_ready"]:
            raise HTTPException(
                503,
                "Database is temporarily unavailable. Please try again in a moment.",
            )
        if not status["data_ready"]:
            seed_status = getattr(request.app.state, "seed_status", "disabled")
            if seed_status == "running":
                msg = "Menu data is still initializing. Please try again shortly."
            else:
                msg = (
                    "Menu data is not initialized yet. "
                    "Run `python -m app.seed` to load the dataset."
                )
            raise HTTPException(503, msg)
        request.app.state.data_ready = True

    @app.exception_handler(DomainError)
    def domain_error(_request, exc: DomainError):
        status = {
            "NOT_FOUND": 404,
            "UNAUTHORIZED": 401,
            "BAD_ARGUMENTS": 422,
        }.get(exc.code, 409)

        return JSONResponse(exc.to_dict(), status)

    @app.exception_handler(StorageError)
    def storage_error(_request, exc: StorageError):
        return JSONResponse(
            {"error": exc.code, "message": exc.message},
            status_code=exc.status_code,
        )

    @app.exception_handler(OperationalError)
    @app.exception_handler(SATimeoutError)
    def db_unavailable(_request, exc):
        logger.warning("DB UNAVAILABLE: %s", type(exc).__name__)
        return JSONResponse(
            {
                "error": "DATABASE_UNAVAILABLE",
                "message": "Database is temporarily unavailable. Please try again in a moment.",
            },
            status_code=503,
        )

    @app.exception_handler(ProgrammingError)
    def db_schema_error(request: Request, exc: ProgrammingError):
        orig = getattr(exc, "orig", None)
        sqlstate = getattr(orig, "sqlstate", None) or getattr(orig, "pgcode", None)
        orig_type = type(orig).__name__ if orig is not None else type(exc).__name__
        detail_line = (str(orig or exc).splitlines() or [""])[0][:200]
        logger.warning(
            "DB PROGRAMMING ERROR: type=%s sqlstate=%s detail=%s",
            orig_type,
            sqlstate,
            detail_line,
        )

        is_missing_table = sqlstate == "42P01" or "no such table" in detail_line.lower()
        is_missing_column = sqlstate == "42703" or "no such column" in detail_line.lower()

        if is_missing_table:
            request.app.state.data_ready = False
            if getattr(request.app.state, "schema_status", "disabled") == "running":
                return JSONResponse(
                    {
                        "error": "DATABASE_INITIALIZING",
                        "message": "Database tables are being initialized. Please try again in a moment.",
                    },
                    status_code=503,
                )
            return JSONResponse(
                {
                    "error": "DATABASE_NOT_INITIALIZED",
                    "message": (
                        "Database schema is missing a required table. "
                        "Check /health for missing_tables or run `python -m app.seed --schema-only`."
                    ),
                },
                status_code=503,
            )

        if is_missing_column:
            return JSONResponse(
                {
                    "error": "DATABASE_SCHEMA_MISMATCH",
                    "message": "Database schema is missing an expected column. Check server logs for details.",
                },
                status_code=500,
            )

        return JSONResponse(
            {
                "error": "DATABASE_QUERY_ERROR",
                "message": "Database query error. Check server logs for details.",
            },
            status_code=500,
        )

    def _health_payload(request: Request) -> dict:
        app_ready = bool(getattr(request.app.state, "app_ready", False))
        schema_status = getattr(request.app.state, "schema_status", "disabled")
        seed_status = getattr(request.app.state, "seed_status", "disabled")
        db_status = check_database()
        if db_status["schema_ready"] and db_status["data_ready"]:
            request.app.state.data_ready = True
        elif db_status["error"] in ("tables_missing", "empty_dataset"):
            request.app.state.data_ready = False
        overall = (
            "healthy"
            if (
                app_ready
                and db_status["database_ready"]
                and db_status["schema_ready"]
                and db_status["data_ready"]
            )
            else "degraded"
        )
        return {
            "status": overall,
            "app_ready": app_ready,
            "database_ready": db_status["database_ready"],
            "schema_ready": db_status["schema_ready"],
            "missing_tables": db_status["missing_tables"],
            "data_ready": db_status["data_ready"],
            "schema_status": schema_status,
            "seed_status": seed_status,
            "db_latency_ms": db_status["db_latency_ms"],
            **({"reason": db_status["error"]} if db_status["error"] else {}),
        }

    @app.get("/")
    def root(request: Request):
        return {
            "status": "ok",
            "service": "Twiggy Genie API",
            "app_ready": bool(getattr(request.app.state, "app_ready", False)),
        }

    @app.get("/health")
    def health(request: Request):
        """Lightweight liveness endpoint reporting app and DB readiness separately."""
        return _health_payload(request)

    @app.get("/health/ready")
    def health_ready(request: Request):
        """Strict readiness check: 200 only when app, DB, and dataset are ready."""
        payload = _health_payload(request)
        code = 200 if payload["status"] == "healthy" else 503
        return JSONResponse(payload, status_code=code)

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
        t0 = time.perf_counter()
        email = body.email.strip().lower()
        logger.info("LOGIN: request received for %s", email.split("@")[0] + "@…")

        # 1) Acquire DB connection separately from query execution so pool/network
        #    latency is visible, and release the connection BEFORE bcrypt runs.
        t_conn = time.perf_counter()
        with engine.connect() as conn:
            conn_ms = (time.perf_counter() - t_conn) * 1000
            t_lookup = time.perf_counter()
            row = conn.execute(
                select(User.id, User.password_hash).where(User.email == email)
            ).first()
            lookup_ms = (time.perf_counter() - t_lookup) * 1000

        if not row:
            logger.info(
                "LOGIN: unknown email (conn=%.0fms lookup=%.0fms total=%.0fms)",
                conn_ms,
                lookup_ms,
                (time.perf_counter() - t0) * 1000,
            )
            raise HTTPException(401, "Wrong email or password")

        user_id, password_hash = row

        # 2) Verify password outside the DB transaction so slow bcrypt never holds
        #    a pooled connection (critical with Supabase free-tier pool_size=3).
        t_pw = time.perf_counter()
        pw_ok = verify_password(body.password, password_hash)
        pw_ms = (time.perf_counter() - t_pw) * 1000

        if not pw_ok:
            logger.info(
                "LOGIN: bad password (conn=%.0fms lookup=%.0fms bcrypt=%.0fms total=%.0fms)",
                conn_ms,
                lookup_ms,
                pw_ms,
                (time.perf_counter() - t0) * 1000,
            )
            raise HTTPException(401, "Wrong email or password")

        # 3) Generate JWT token.
        t_jwt = time.perf_counter()
        result = issue(user_id)
        jwt_ms = (time.perf_counter() - t_jwt) * 1000

        logger.info(
            "LOGIN: success (conn=%.0fms lookup=%.0fms bcrypt=%.0fms jwt=%.0fms total=%.0fms)",
            conn_ms,
            lookup_ms,
            pw_ms,
            jwt_ms,
            (time.perf_counter() - t0) * 1000,
        )
        return result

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
            sync_default_profile_from_user(db, user)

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

    # ── User Profiles (named sub-profiles under one account) ────────────────

    class UserProfileIn(BaseModel):
        profile_name: str = Field(min_length=1, max_length=80)
        relationship: str = Field("", max_length=50)
        diet: str = "veg"
        allergens: list[str] = []
        city: str | None = Field(None, max_length=50)
        address: str = Field("", max_length=300)
        budget: int | None = Field(None, gt=0)

        _diet = field_validator("diet")(
            classmethod(lambda cls, v: normalize_diet(v))
        )
        _allergens = field_validator("allergens")(
            classmethod(lambda cls, v: normalize_allergens(v))
        )

    def _own_profile(db, user_id: int, profile_id: int) -> "UserProfile":
        from sqlalchemy import select as _select
        p = db.scalar(_select(UserProfile).where(
            UserProfile.id == profile_id,
            UserProfile.user_id == user_id,
        ))
        if not p:
            raise HTTPException(404, "Profile not found")
        return p

    @app.get("/api/profiles")
    def list_profiles(user_id: int = Depends(current_user)):
        """Return all named profiles for the authenticated user with signed photo URLs."""
        from sqlalchemy import select as _select
        with session_scope() as db:
            user = db.get(User, user_id)
            if user:
                # Backfill legacy accounts safely (no duplicates, idempotent).
                ensure_default_profile(db, user)
            rows = db.scalars(
                _select(UserProfile)
                .where(UserProfile.user_id == user_id)
                .order_by(UserProfile.is_default.desc(), UserProfile.created_at.asc(), UserProfile.id.asc())
            ).all()
            views_data = [
                (
                    p.id,
                    p.profile_name,
                    p.relationship,
                    p.diet,
                    p.allergens,
                    p.city,
                    p.address,
                    p.budget,
                    p.photo_path if storage.is_owned_photo_path(p.photo_path, user_id, p.id) else None,
                    p.is_default,
                    p.is_active,
                    p.created_at,
                    p.updated_at,
                )
                for p in rows
            ]
            owned_paths = [row[8] for row in views_data if row[8]]
        # Sign outside the DB transaction so external HTTP never holds a pooled connection.
        signed_map = storage.create_signed_urls(owned_paths) if owned_paths else {}
        return [
            {
                "id":           pid,
                "profile_name": name,
                "relationship": rel,
                "diet":         diet,
                "allergens":    allergens,
                "city":         city,
                "address":      address,
                "budget":       budget,
                "photo_path":   photo_path,
                "photo_url":    signed_map.get(photo_path) if photo_path else None,
                "is_default":   is_default,
                "is_active":    is_active,
                "created_at":   created_at.isoformat(),
                "updated_at":   updated_at.isoformat() if updated_at else None,
            }
            for (
                pid, name, rel, diet, allergens, city, address,
                budget, photo_path, is_default, is_active, created_at, updated_at,
            ) in views_data
        ]

    @app.post("/api/profiles", status_code=201)
    def create_profile(body: UserProfileIn, user_id: int = Depends(current_user)):
        """Create an additional named profile under the authenticated account."""
        with session_scope() as db:
            user = db.get(User, user_id)
            if user:
                # Guarantee the account always has its primary default profile first.
                ensure_default_profile(db, user)
            p = UserProfile(
                user_id=user_id,
                profile_name=body.profile_name,
                relationship=body.relationship or "Other",
                diet=body.diet,
                allergens=body.allergens,
                city=body.city,
                address=body.address,
                budget=body.budget,
                is_default=False,
                is_active=False,
            )
            db.add(p)
            db.flush()
            return _profile_view(p)

    @app.put("/api/profiles/{profile_id}")
    def update_profile(
        profile_id: int,
        body: UserProfileIn,
        user_id: int = Depends(current_user),
    ):
        with session_scope() as db:
            p = _own_profile(db, user_id, profile_id)
            p.profile_name = body.profile_name
            p.relationship  = body.relationship
            p.diet          = body.diet
            p.allergens     = body.allergens
            p.city          = body.city
            p.address       = body.address
            p.budget        = body.budget
            view = _profile_view(p, include_signed_url=False)
        if view["photo_path"]:
            view["photo_url"] = storage.create_signed_url(view["photo_path"])
        return view

    @app.delete("/api/profiles/{profile_id}", status_code=204)
    def delete_profile(profile_id: int, user_id: int = Depends(current_user)):
        from sqlalchemy import select as _select
        old_photo_path = None
        with session_scope() as db:
            p = _own_profile(db, user_id, profile_id)
            if p.is_default:
                raise HTTPException(
                    409,
                    "The primary default profile cannot be deleted.",
                )
            if storage.is_owned_photo_path(p.photo_path, user_id, p.id):
                old_photo_path = p.photo_path
            was_active = p.is_active
            db.delete(p)
            # If deleted profile was active, fall back to the default profile (or latest remaining).
            db.flush()
            if was_active:
                fallback = db.scalar(
                    _select(UserProfile)
                    .where(UserProfile.user_id == user_id)
                    .order_by(UserProfile.is_default.desc(), UserProfile.created_at.desc())
                    .limit(1)
                )
                if fallback:
                    fallback.is_active = True
        if old_photo_path:
            storage.delete_profile_photo(old_photo_path)

    @app.post("/api/profiles/{profile_id}/photo")
    async def upload_profile_photo(
        profile_id: int,
        file: UploadFile = File(...),
        user_id: int = Depends(current_user),
    ):
        """Upload or replace a profile photo in the private Supabase Storage bucket."""
        with session_scope() as db:
            p = _own_profile(db, user_id, profile_id)
            old_photo_path = p.photo_path if storage.is_owned_photo_path(p.photo_path, user_id, p.id) else None

        # Read at most max_bytes + 1 so oversized uploads cannot exhaust memory.
        raw = await file.read(config.PROFILE_PHOTO_MAX_BYTES + 1)
        image = storage.validate_image(raw, file.content_type)

        # Upload outside DB transaction, then persist the new storage path.
        new_path = storage.upload_profile_photo(user_id, profile_id, image)
        try:
            with session_scope() as db:
                p = _own_profile(db, user_id, profile_id)
                p.photo_path = new_path
                view = _profile_view(p, include_signed_url=False)
        except Exception:
            storage.delete_profile_photo(new_path)
            raise

        if old_photo_path and old_photo_path != new_path:
            storage.delete_profile_photo(old_photo_path)

        view["photo_url"] = storage.create_signed_url(new_path)
        return view

    @app.get("/api/profiles/{profile_id}/photo-url")
    def get_profile_photo_url(
        profile_id: int,
        user_id: int = Depends(current_user),
    ):
        """Return a fresh short-lived signed URL for an owned profile photo."""
        with session_scope() as db:
            p = _own_profile(db, user_id, profile_id)
            photo_path = p.photo_path if storage.is_owned_photo_path(p.photo_path, user_id, p.id) else None
        if not photo_path:
            raise HTTPException(404, "No profile photo found")
        signed = storage.create_signed_url(photo_path)
        if not signed:
            raise StorageError(
                "STORAGE_UNAVAILABLE",
                "Could not generate profile photo URL.",
                status_code=503,
            )
        return {"photo_path": photo_path, "photo_url": signed, "expires_in": config.PROFILE_PHOTO_URL_TTL}

    @app.delete("/api/profiles/{profile_id}/photo")
    def remove_profile_photo(
        profile_id: int,
        user_id: int = Depends(current_user),
    ):
        """Remove a profile photo from the owned profile and delete it from storage."""
        with session_scope() as db:
            p = _own_profile(db, user_id, profile_id)
            old_photo_path = p.photo_path if storage.is_owned_photo_path(p.photo_path, user_id, p.id) else None
            p.photo_path = None
            view = _profile_view(p, include_signed_url=False)
        if old_photo_path:
            storage.delete_profile_photo(old_photo_path)
        view["photo_url"] = None
        return view

    @app.post("/api/profiles/{profile_id}/activate")
    def activate_profile(profile_id: int, user_id: int = Depends(current_user)):
        """Set a profile as the active one; deactivates all others."""
        from sqlalchemy import select as _select
        with session_scope() as db:
            # Deactivate all first
            for p in db.scalars(
                _select(UserProfile).where(UserProfile.user_id == user_id)
            ):
                p.is_active = False
            # Activate the requested one
            target = _own_profile(db, user_id, profile_id)
            target.is_active = True
            view = _profile_view(target, include_signed_url=False)
        if view["photo_path"]:
            view["photo_url"] = storage.create_signed_url(view["photo_path"])
        return view

    def _profile_view(p: "UserProfile", *, include_signed_url: bool = True) -> dict:
        owned_path = p.photo_path if storage.is_owned_photo_path(p.photo_path, p.user_id, p.id) else None
        photo_url = storage.create_signed_url(owned_path) if (include_signed_url and owned_path) else None
        return {
            "id":           p.id,
            "profile_name": p.profile_name,
            "relationship": p.relationship,
            "diet":         p.diet,
            "allergens":    p.allergens,
            "city":         p.city,
            "address":      p.address,
            "budget":       p.budget,
            "photo_path":   owned_path,
            "photo_url":    photo_url,
            "is_default":   p.is_default,
            "is_active":    p.is_active,
            "created_at":   p.created_at.isoformat(),
            "updated_at":   p.updated_at.isoformat() if p.updated_at else None,
        }

    @app.post("/api/tools/{name}")
    def run_tool(
        name: str,
        args: dict,
        user_id: int = Depends(current_user),
        _data: None = Depends(require_data),
    ):
        """REST access to the same eight tools used by the web UI."""

        if name not in tools.TOOLS:
            raise HTTPException(404, "Unknown tool")

        return tools.call(user_id, name, args)

    @app.post("/api/chat/stream")
    def chat_stream(
        body: ChatIn,
        user_id: int = Depends(current_user),
        _data: None = Depends(require_data),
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
