
"""Environment configuration. Every secret comes from the environment."""
import os
import secrets
from pathlib import Path


def _flag(name: str, default: str) -> bool:
    return os.getenv(name, default).lower() in ("1", "true", "yes")


DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql+psycopg://twiggy:twiggy@localhost:5432/twiggy"
)

# Without JWT_SECRET a random key is used, so tokens stop working after a restart.
JWT_SECRET = os.getenv("JWT_SECRET") or secrets.token_hex(32)

JWT_TTL_MINUTES = int(os.getenv("JWT_TTL_MINUTES", "1440"))
CONFIRMATION_TTL_SECONDS = int(os.getenv("CONFIRMATION_TTL_SECONDS", "600"))
ORDER_STEP_SECONDS = int(os.getenv("ORDER_STEP_SECONDS", "60"))

HIGH_VALUE_LIMIT = 2000

ENFORCE_OPEN_HOURS = _flag("ENFORCE_OPEN_HOURS", "false")
AUTO_CREATE_TABLES = _flag("AUTO_CREATE_TABLES", "true")
AUTO_SEED = _flag("AUTO_SEED", "false")
SEED_BATCH_SIZE = max(1, int(os.getenv("SEED_BATCH_SIZE", "250")))
DB_CONNECT_TIMEOUT = max(1, int(os.getenv("DB_CONNECT_TIMEOUT", "5")))
EVAL_ENABLED = _flag("EVAL_ENABLED", "true")
EVAL_SECRET = os.getenv("EVAL_SECRET", "")

# CORS: allow local dev ports plus any deployed frontend origin.
# In production set CORS_ORIGINS in the Render environment to the exact
# Vercel URL (e.g. https://twiggy-genie-ashy-xi.vercel.app).
# Multiple origins are comma-separated.
CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:3000,http://localhost:3001,http://localhost:3005,"
        "http://localhost:3006,"
        "https://twiggy-genie-ashy-xi.vercel.app"
    ).split(",")
    if origin.strip()
]

MCP_ALLOWED_HOSTS = os.getenv(
    "MCP_ALLOWED_HOSTS",
    "localhost:*,127.0.0.1:*,testserver"
).split(",")

ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY", "")
LLM_MODEL = os.getenv("LLM_MODEL", "claude-sonnet-5-6")

# Supabase Storage (server-side only — NEVER expose service role key to frontend).
SUPABASE_URL = os.getenv("SUPABASE_URL", "").strip().rstrip("/")
SUPABASE_SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "").strip()
PROFILE_PHOTOS_BUCKET = os.getenv("PROFILE_PHOTOS_BUCKET", "profile-photos").strip() or "profile-photos"
PROFILE_PHOTO_MAX_BYTES = max(
    1, int(os.getenv("PROFILE_PHOTO_MAX_BYTES", str(5 * 1024 * 1024)))
)
PROFILE_PHOTO_URL_TTL = max(60, int(os.getenv("PROFILE_PHOTO_URL_TTL", "3600")))

DATA_DIR = Path(
    os.getenv("DATA_DIR", Path(__file__).resolve().parents[2] / "data")
)
