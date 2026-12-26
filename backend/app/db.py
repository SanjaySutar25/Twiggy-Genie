from contextlib import contextmanager

from sqlalchemy import create_engine, event, text
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from . import config

# ── Connect args ─────────────────────────────────────────────────────────────
# prepare_threshold=None  — required by Supabase/pgBouncer (no prepared stmts)
# connect_timeout         — fail fast if the DB is unreachable instead of
#                           hanging the login request for 30+ seconds
_connect_args: dict = {
    "prepare_threshold": None,
    "connect_timeout": 10,       # seconds: abort connection attempt after 10 s
}

_url = config.DATABASE_URL.lower()
_needs_ssl = (
    "supabase" in _url
    or ".supabase.co" in _url
    or "render.com" in _url
) and "sslmode=" not in _url

if _needs_ssl:
    _connect_args["sslmode"] = "require"

# ── Engine ────────────────────────────────────────────────────────────────────
# pool_pre_ping     — verify connections before use; evicts stale ones
# pool_size / max_overflow — controlled so Supabase free-tier (25 conn limit)
#                            is never exhausted even under bursts
# pool_timeout      — wait at most 5 s for a free connection before failing
# pool_recycle      — close connections older than 5 min to avoid Supabase
#                     idle-timeout disconnects
engine = create_engine(
    config.DATABASE_URL,
    pool_pre_ping=True,
    pool_size=3,
    max_overflow=5,
    pool_timeout=5,
    pool_recycle=300,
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
