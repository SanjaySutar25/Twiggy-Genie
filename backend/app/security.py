from datetime import timedelta

import bcrypt
import jwt

from . import config
from .models import now


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode()[:72], bcrypt.gensalt()).decode()


def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode()[:72], hashed.encode())


def create_token(user_id: int) -> str:
    claims = {"sub": str(user_id), "iat": now(), "exp": now() + timedelta(minutes=config.JWT_TTL_MINUTES)}
    return jwt.encode(claims, config.JWT_SECRET, algorithm="HS256")


def user_id_from_header(header: str | None) -> int | None:
    scheme, _, token = (header or "").partition(" ")
    if scheme.lower() != "bearer" or not token:
        return None
    try:
        claims = jwt.decode(token, config.JWT_SECRET, algorithms=["HS256"],
                            options={"require": ["exp", "sub"]})
        return int(claims["sub"])
    except (jwt.InvalidTokenError, ValueError):
        return None
