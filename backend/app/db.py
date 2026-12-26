from contextlib import contextmanager
import time

from sqlalchemy import create_engine, text
from sqlalchemy.exc import OperationalError, ProgrammingError, SQLAlchemyError, TimeoutError as SATimeoutError
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from . import config

# ── Connect args ─────────────────────────────────────────────────────────────
# prepare_threshold=None  — required by Supabase/pgBouncer (no prepared stmts)
# connect_timeout         — fail fast if the DB is unreachable instead of
#                           hanging requests for 30+ seconds
_url = config.DATABASE_URL.lower()
_is_postgres = _url.startswith("postgresql")

_connect_args: dict = {}
if _is_postgres:
    _connect_args = {
        "prepare_threshold": None,
        "connect_timeout": config.DB_CONNECT_TIMEOUT,
    }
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
_engine_kwargs: dict = {
    "pool_pre_ping": True,
    "connect_args": _connect_args,
}
if _is_postgres:
    _engine_kwargs.update(
        pool_size=3,
        max_overflow=5,
        pool_timeout=5,
        pool_recycle=300,
    )

engine = create_engine(config.DATABASE_URL, **_engine_kwargs)

SessionLocal = sessionmaker(engine, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


@contextmanager
def session_scope():
    """One transaction: commit on success, roll back on any error."""
    with SessionLocal() as db, db.begin():
        yield db


def check_database() -> dict:
    """Lightweight liveness/readiness check for database and seeded data.

    Never raises and never runs seeding. Reports DB reachability and dataset
    availability separately so /health stays fast and informative.
    """
    t0 = time.perf_counter()
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
            latency_ms = round((time.perf_counter() - t0) * 1000, 1)

            try:
                has_restaurants = conn.execute(
                    text("SELECT 1 FROM restaurants LIMIT 1")
                ).first() is not None
                has_dishes = conn.execute(
                    text("SELECT 1 FROM dishes LIMIT 1")
                ).first() is not None
                data_ready = has_restaurants and has_dishes
                data_reason = None if data_ready else "empty_dataset"
            except ProgrammingError:
                data_ready = False
                data_reason = "tables_missing"
            except OperationalError as exc:
                if "no such table" in str(exc).lower():
                    data_ready = False
                    data_reason = "tables_missing"
                else:
                    raise

            return {
                "database_ready": True,
                "data_ready": data_ready,
                "db_latency_ms": latency_ms,
                "error": data_reason,
            }
    except (OperationalError, SATimeoutError):
        return {
            "database_ready": False,
            "data_ready": False,
            "db_latency_ms": None,
            "error": "database_unavailable",
        }
    except SQLAlchemyError:
        return {
            "database_ready": False,
            "data_ready": False,
            "db_latency_ms": None,
            "error": "database_error",
        }
