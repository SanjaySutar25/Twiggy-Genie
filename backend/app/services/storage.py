"""Private Supabase Storage service for profile photos.

All credentials (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`) stay strictly
server-side. The frontend uploads via FastAPI and only receives short-lived
authenticated signed URLs.
"""
import logging
import uuid
from dataclasses import dataclass
from urllib.parse import quote

import httpx

from .. import config

logger = logging.getLogger("genie.storage")

ALLOWED_TYPES: dict[str, str] = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
}

_REQUEST_TIMEOUT = 15.0


class StorageError(Exception):
    """Base error for profile photo storage operations."""

    def __init__(self, code: str, message: str, status_code: int = 502):
        super().__init__(message)
        self.code = code
        self.message = message
        self.status_code = status_code


class StorageNotConfiguredError(StorageError):
    def __init__(self):
        super().__init__(
            "STORAGE_NOT_CONFIGURED",
            "Profile photo storage is not configured on the server yet.",
            status_code=503,
        )


@dataclass(frozen=True)
class ValidatedImage:
    content: bytes
    content_type: str
    extension: str


def _detect_image_type(data: bytes) -> str | None:
    """Inspect magic bytes so spoofed MIME types or filenames are rejected."""
    if len(data) >= 3 and data[:3] == b"\xff\xd8\xff":
        return "image/jpeg"
    if len(data) >= 8 and data[:8] == b"\x89PNG\r\n\x1a\n":
        return "image/png"
    if len(data) >= 12 and data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "image/webp"
    return None


def validate_image(data: bytes, declared_content_type: str | None) -> ValidatedImage:
    """Validate image size (<= 5 MB), declared MIME type, and actual magic bytes."""
    if not data:
        raise StorageError("EMPTY_FILE", "Please select an image file.", status_code=400)
    if len(data) > config.PROFILE_PHOTO_MAX_BYTES:
        max_mb = config.PROFILE_PHOTO_MAX_BYTES // (1024 * 1024) or 1
        raise StorageError(
            "FILE_TOO_LARGE",
            f"Image must be {max_mb} MB or smaller.",
            status_code=413,
        )

    detected = _detect_image_type(data)
    if detected not in ALLOWED_TYPES:
        raise StorageError(
            "INVALID_IMAGE_TYPE",
            "Only JPEG, PNG, and WebP images are allowed.",
            status_code=415,
        )

    declared = (declared_content_type or "").split(";", 1)[0].strip().lower()
    if declared and declared not in ("application/octet-stream", detected):
        # Allow image/jpg alias for JPEG.
        if not (declared == "image/jpg" and detected == "image/jpeg"):
            raise StorageError(
                "IMAGE_TYPE_MISMATCH",
                "Image content does not match the declared file type.",
                status_code=415,
            )

    return ValidatedImage(
        content=data,
        content_type=detected,
        extension=ALLOWED_TYPES[detected],
    )


def profile_photo_prefix(user_id: int, profile_id: int) -> str:
    return f"users/{user_id}/profiles/{profile_id}/"


def build_photo_path(user_id: int, profile_id: int, extension: str) -> str:
    if extension not in ("jpg", "png", "webp"):
        raise ValueError(f"Unsupported extension: {extension}")
    return f"{profile_photo_prefix(user_id, profile_id)}{uuid.uuid4().hex}.{extension}"


def is_owned_photo_path(path: str | None, user_id: int, profile_id: int) -> bool:
    """Ensure a storage path belongs strictly to this user's profile with no traversal."""
    if not path or ".." in path or "\\" in path or path.startswith("/"):
        return False
    return path.startswith(profile_photo_prefix(user_id, profile_id))


def is_configured() -> bool:
    return bool(config.SUPABASE_URL and config.SUPABASE_SERVICE_ROLE_KEY)


def _headers(extra: dict[str, str] | None = None) -> dict[str, str]:
    key = config.SUPABASE_SERVICE_ROLE_KEY.strip()
    base = {"apikey": key}
    # Legacy service_role JWTs (eyJ...) require Bearer auth; newer Supabase
    # opaque secret keys (sb_secret_...) must NOT be sent as Bearer JWTs.
    if not key.startswith("sb_"):
        base["Authorization"] = f"Bearer {key}"
    if extra:
        base.update(extra)
    return base


def _supabase_error_detail(resp: httpx.Response) -> str:
    try:
        data = resp.json()
        if isinstance(data, dict):
            msg = data.get("message") or data.get("error") or ""
            return str(msg)[:200]
    except Exception:
        pass
    return (resp.text or "").strip().splitlines()[0][:200] if (resp.text or "").strip() else ""


def _encode_path(path: str) -> str:
    return quote(path, safe="/")


def _absolute_signed_url(raw_signed_url: str) -> str:
    if raw_signed_url.startswith("http://") or raw_signed_url.startswith("https://"):
        return raw_signed_url
    if raw_signed_url.startswith("/storage/v1"):
        return f"{config.SUPABASE_URL}{raw_signed_url}"
    if raw_signed_url.startswith("/"):
        return f"{config.SUPABASE_URL}/storage/v1{raw_signed_url}"
    return f"{config.SUPABASE_URL}/storage/v1/{raw_signed_url}"


def upload_profile_photo(user_id: int, profile_id: int, image: ValidatedImage) -> str:
    """Upload validated image bytes to the private Supabase Storage bucket."""
    if not is_configured():
        raise StorageNotConfiguredError()

    path = build_photo_path(user_id, profile_id, image.extension)
    url = f"{config.SUPABASE_URL}/storage/v1/object/{config.PROFILE_PHOTOS_BUCKET}/{_encode_path(path)}"
    try:
        with httpx.Client(timeout=_REQUEST_TIMEOUT) as client:
            resp = client.post(
                url,
                headers=_headers({"Content-Type": image.content_type, "x-upsert": "false"}),
                content=image.content,
            )
    except httpx.HTTPError as exc:
        logger.warning("STORAGE upload network error: %s", type(exc).__name__)
        raise StorageError("STORAGE_UNAVAILABLE", "Could not reach photo storage.", status_code=503) from exc

    if resp.status_code not in (200, 201):
        detail = _supabase_error_detail(resp)
        logger.warning(
            "STORAGE upload failed: bucket=%s status=%s detail=%s",
            config.PROFILE_PHOTOS_BUCKET,
            resp.status_code,
            detail,
        )
        low = detail.lower()
        if "bucket not found" in low or resp.status_code == 404:
            msg = f"Storage bucket '{config.PROFILE_PHOTOS_BUCKET}' not found in Supabase."
        elif resp.status_code in (401, 403) or "jwt" in low or "invalid api key" in low:
            msg = "Supabase Storage authentication failed. Check SUPABASE_SERVICE_ROLE_KEY and SUPABASE_URL."
        else:
            msg = f"Failed to upload profile photo ({resp.status_code}): {detail}" if detail else "Failed to upload profile photo."
        raise StorageError("STORAGE_UPLOAD_FAILED", msg, status_code=502)

    return path


def create_signed_url(path: str, expires_in: int | None = None) -> str | None:
    """Generate a short-lived signed URL for a single private object."""
    if not path or not is_configured():
        return None
    ttl = expires_in or config.PROFILE_PHOTO_URL_TTL
    url = f"{config.SUPABASE_URL}/storage/v1/object/sign/{config.PROFILE_PHOTOS_BUCKET}/{_encode_path(path)}"
    try:
        with httpx.Client(timeout=_REQUEST_TIMEOUT) as client:
            resp = client.post(url, headers=_headers({"Content-Type": "application/json"}), json={"expiresIn": ttl})
    except httpx.HTTPError as exc:
        logger.warning("STORAGE sign network error: %s", type(exc).__name__)
        return None

    if resp.status_code != 200:
        logger.warning(
            "STORAGE sign failed: bucket=%s status=%s detail=%s",
            config.PROFILE_PHOTOS_BUCKET,
            resp.status_code,
            _supabase_error_detail(resp),
        )
        return None

    data = resp.json()
    raw = data.get("signedURL") or data.get("signedUrl")
    return _absolute_signed_url(raw) if raw else None


def create_signed_urls(paths: list[str], expires_in: int | None = None) -> dict[str, str]:
    """Batch-sign multiple private object paths in one Supabase Storage request."""
    unique = [p for p in dict.fromkeys(paths) if p]
    if not unique or not is_configured():
        return {}
    if len(unique) == 1:
        one = create_signed_url(unique[0], expires_in=expires_in)
        return {unique[0]: one} if one else {}

    ttl = expires_in or config.PROFILE_PHOTO_URL_TTL
    url = f"{config.SUPABASE_URL}/storage/v1/object/sign/{config.PROFILE_PHOTOS_BUCKET}"
    try:
        with httpx.Client(timeout=_REQUEST_TIMEOUT) as client:
            resp = client.post(
                url,
                headers=_headers({"Content-Type": "application/json"}),
                json={"paths": unique, "expiresIn": ttl},
            )
    except httpx.HTTPError as exc:
        logger.warning("STORAGE batch sign network error: %s", type(exc).__name__)
        return {}

    if resp.status_code != 200:
        logger.warning(
            "STORAGE batch sign failed: bucket=%s status=%s detail=%s",
            config.PROFILE_PHOTOS_BUCKET,
            resp.status_code,
            _supabase_error_detail(resp),
        )
        return {}

    signed: dict[str, str] = {}
    for item in resp.json():
        p = item.get("path")
        raw = item.get("signedURL") or item.get("signedUrl")
        if p and raw:
            signed[p] = _absolute_signed_url(raw)
    return signed


def delete_profile_photo(path: str | None) -> bool:
    """Best-effort delete of an object from the private Supabase Storage bucket."""
    if not path or not is_configured():
        return False
    url = f"{config.SUPABASE_URL}/storage/v1/object/{config.PROFILE_PHOTOS_BUCKET}"
    try:
        with httpx.Client(timeout=_REQUEST_TIMEOUT) as client:
            resp = client.request(
                "DELETE",
                url,
                headers=_headers({"Content-Type": "application/json"}),
                json={"prefixes": [path]},
            )
    except httpx.HTTPError as exc:
        logger.warning("STORAGE delete network error: %s", type(exc).__name__)
        return False

    if resp.status_code not in (200, 204):
        logger.warning(
            "STORAGE delete failed: bucket=%s status=%s detail=%s",
            config.PROFILE_PHOTOS_BUCKET,
            resp.status_code,
            _supabase_error_detail(resp),
        )
        return False
    return True
