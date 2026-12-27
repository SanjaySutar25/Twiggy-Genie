"""Helpers for automatic default profile creation and active profile resolution."""
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from ..models import User, UserProfile


def default_profile_name(user: User) -> str:
    """Derive a clean initial profile name from the registered user."""
    name = (user.name or "").strip()
    if name:
        return name[:80]
    email_prefix = (user.email or "").split("@", 1)[0].strip()
    return (email_prefix or "Self")[:80]


def ensure_default_profile(db, user: User) -> UserProfile:
    """Guarantee exactly one default profile exists for `user` (idempotent).

    - If a default profile already exists, return it unchanged.
    - If existing profiles exist (legacy accounts), promote the active/earliest
      one to default without creating duplicates or losing photos/preferences.
    - Otherwise create a new default "Self" profile copied from `user` fields.
    Uses a savepoint so concurrent retries never duplicate or break the outer tx.
    """
    existing_default = db.scalar(
        select(UserProfile).where(
            UserProfile.user_id == user.id,
            UserProfile.is_default.is_(True),
        )
    )
    if existing_default:
        return existing_default

    existing_any = db.scalar(
        select(UserProfile)
        .where(UserProfile.user_id == user.id)
        .order_by(UserProfile.is_active.desc(), UserProfile.created_at.asc(), UserProfile.id.asc())
        .limit(1)
    )
    if existing_any:
        has_active = db.scalar(
            select(UserProfile.id)
            .where(UserProfile.user_id == user.id, UserProfile.is_active.is_(True))
            .limit(1)
        ) is not None
        existing_any.is_default = True
        if not has_active:
            existing_any.is_active = True
        try:
            with db.begin_nested():
                db.flush()
            return existing_any
        except IntegrityError:
            return db.scalar(
                select(UserProfile).where(
                    UserProfile.user_id == user.id,
                    UserProfile.is_default.is_(True),
                )
            )

    has_active = db.scalar(
        select(UserProfile.id)
        .where(UserProfile.user_id == user.id, UserProfile.is_active.is_(True))
        .limit(1)
    ) is not None

    profile = UserProfile(
        user_id=user.id,
        profile_name=default_profile_name(user),
        relationship="Self",
        diet=user.diet,
        allergens=list(user.allergens or []),
        city=user.city,
        address=user.address or "",
        budget=user.budget,
        is_default=True,
        is_active=not has_active,
    )
    try:
        with db.begin_nested():
            db.add(profile)
            db.flush()
        return profile
    except IntegrityError:
        return db.scalar(
            select(UserProfile).where(
                UserProfile.user_id == user.id,
                UserProfile.is_default.is_(True),
            )
        )


def get_active_profile(db, user: User) -> UserProfile | None:
    """Return the user's active profile (falling back to default if none active)."""
    active = db.scalar(
        select(UserProfile)
        .where(UserProfile.user_id == user.id, UserProfile.is_active.is_(True))
        .limit(1)
    )
    if active:
        return active
    return db.scalar(
        select(UserProfile)
        .where(UserProfile.user_id == user.id, UserProfile.is_default.is_(True))
        .limit(1)
    )


def effective_preferences(db, user: User) -> dict:
    """Resolve active profile preferences on the caller's DB session."""
    active = get_active_profile(db, user)
    if active:
        return {
            "profile_id": active.id,
            "profile_name": active.profile_name,
            "relationship": active.relationship,
            "is_default": active.is_default,
            "diet": active.diet,
            "allergens": list(active.allergens or []),
            "city": active.city,
            "address": active.address or "",
            "budget": active.budget,
        }
    return {
        "profile_id": None,
        "profile_name": default_profile_name(user),
        "relationship": "Self",
        "is_default": True,
        "diet": user.diet,
        "allergens": list(user.allergens or []),
        "city": user.city,
        "address": user.address or "",
        "budget": user.budget,
    }


def sync_default_profile_from_user(db, user: User) -> None:
    """Keep the default profile aligned when main account settings change."""
    default_p = ensure_default_profile(db, user)
    default_p.diet = user.diet
    default_p.allergens = list(user.allergens or [])
    default_p.city = user.city
    default_p.address = user.address or ""
    default_p.budget = user.budget
    if (user.name or "").strip() and default_p.profile_name in ("", "Self", "Me"):
        default_p.profile_name = user.name.strip()[:80]
