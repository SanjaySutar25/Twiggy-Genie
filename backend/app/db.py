from contextlib import contextmanager

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from . import config

# Build connect_args.
# Supabase (and most managed PostgreSQL services) require SSL.
# When DATABASE_URL contains 'supabase' or '?sslmode=' is not already present,
# we add sslmode=require via connect_args so psycopg3 enforces TLS.
_connect_args: dict = {
    "prepare_threshold": None,  # disable prepared statements (required by Supabase/pgBouncer)
}

_url = config.DATABASE_URL.lower()
_needs_ssl = (
    "supabase" in _url
    or ".supabase.co" in _url
    or "render.com" in _url
) and "sslmode=" not in _url

if _needs_ssl:
    _connect_args["sslmode"] = "require"

engine = create_engine(
    config.DATABASE_URL,
    pool_pre_ping=True,
    connect_args=_connect_args,
)

SessionLocal = sessionmaker(engine, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


@contextmanager
def session_scope():
    """One transaction: commit on success, roll back on any error."""
    with SessionLocal() as db, db.begin():
        yield db
