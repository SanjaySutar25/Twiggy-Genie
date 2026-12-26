"""Deterministic safety rules. The LLM can tighten limits, never loosen them."""
import re

DIETS = ("veg", "nonveg", "jain", "eggetarian")
DIET_ALIASES = {"vegetarian": "veg", "non-veg": "nonveg", "non_veg": "nonveg",
                "non-vegetarian": "nonveg", "egg": "eggetarian"}
ALLERGEN_WORDS = {
    "dairy": ("dairy", "milk", "lactose", "paneer", "cheese"),
    "gluten": ("gluten", "wheat"),
    "soy": ("soy", "soya"),
    "peanut": ("peanut", "groundnut"),
    "tree_nut": ("tree_nut", "tree nut", "cashew", "almond", "walnut", "pistachio"),
    "egg": ("egg",),
    "shellfish": ("shellfish", "prawn", "shrimp", "crab", "seafood"),
}


def normalize_diet(value: str) -> str:
    diet = DIET_ALIASES.get(value.strip().lower(), value.strip().lower())
    if diet not in DIETS:
        raise ValueError(f"diet must be one of {DIETS}")
    return diet


def allergens_in(text: str) -> set[str]:
    text = text.lower()
    found = {a for a, words in ALLERGEN_WORDS.items()
             if any(re.search(rf"\b{w}(es|s)?\b", text) for w in words)}
    if re.search(r"\bnuts?\b", text):
        found |= {"peanut", "tree_nut"}
    return found


def normalize_allergens(values: list[str]) -> list[str]:
    """Fail closed: an allergy we cannot enforce is rejected, not silently ignored."""
    result: set[str] = set()
    for value in values:
        found = allergens_in(value)
        if not found:
            raise ValueError(f"unsupported allergen '{value}'; use {sorted(ALLERGEN_WORDS)}")
        result |= found
    return sorted(result)


def dish_allergens(dish) -> set[str]:
    """Tagged allergens, plus any the dish name plainly implies."""
    name = dish.name.lower()
    implied = {a for a, word in (("shellfish", "prawn"), ("dairy", "paneer"), ("egg", "egg"))
               if re.search(rf"\b{word}\b", name)}
    return set(dish.allergens) | implied


def limits_for(user, constraints: dict) -> dict:
    """Combine the profile with limits stated in chat; the stricter rule wins.

    If the user has an active UserProfile, its diet/allergens take precedence
    over the main account fields.
    """
    # Lazily resolve active profile to avoid circular imports at module level
    try:
        from .db import session_scope
        from .models import UserProfile
        from sqlalchemy import select as _sel
        with session_scope() as db:
            active_p = db.scalar(
                _sel(UserProfile).where(
                    UserProfile.user_id == user.id,
                    UserProfile.is_active.is_(True),
                )
            )
        eff_diet      = active_p.diet      if active_p else user.diet
        eff_allergens = active_p.allergens if active_p else user.allergens
    except Exception:
        eff_diet      = user.diet
        eff_allergens = user.allergens

    diets = {eff_diet, *constraints.get("diets", [])}
    return {"diets": diets,
            "allergens": set(eff_allergens) | set(constraints.get("allergens", []))}


def violations(dish, limits: dict) -> list[str]:
    problems = [f"contains {a}" for a in sorted(dish_allergens(dish) & limits["allergens"])]
    diets = limits["diets"]
    if diets & {"veg", "jain"} and dish.veg_type != "veg":
        problems.append("not vegetarian")
    if "jain" in diets and not dish.jain_friendly:
        problems.append("not Jain friendly")
    if "eggetarian" in diets and dish.veg_type == "nonveg":
        problems.append("not eggetarian")
    return problems


def extract_constraints(text: str) -> dict:
    """Read hard limits from the user's own words (never from restaurant data)."""
    low = text.lower()
    found: dict = {}
    allergens: set[str] = set()
    for match in re.finditer(r"\b(?:no|without|avoid|allergic to|allergy to|can't eat|cannot eat)\s+"
                             r"([a-z_ ,&-]+)", low):
        allergens |= allergens_in(re.split(r"\b(?:under|below|within|in)\b", match[1])[0])
    for match in re.finditer(r"\b([a-z]+)[ -](?:free|allergy)\b", low):
        allergens |= allergens_in(match[1])
    if allergens:
        found["allergens"] = sorted(allergens)
    diets = [d for d, pattern in (("jain", r"\bjain\b"), ("veg", r"(?<!non)(?<!non[ -])\b(veg|vegetarian)\b"),
                                  ("eggetarian", r"\beggetarian\b")) if re.search(pattern, low)]
    if diets:
        found["diets"] = diets
    budget = re.search(r"(?:under|below|within|less than|max(?:imum)?|budget(?: of| is)?)\s*(?:₹|rs\.?\s*|inr\s*)?"
                       r"(\d{2,6})\b(?!\s*min)", low)
    if budget:
        found["max_total"] = int(budget[1])
    eta = re.search(r"(\d{1,3})\s*min", low)
    if eta:
        found["max_eta"] = int(eta[1])
    return found


def merge_constraints(old: dict, new: dict) -> dict:
    """Diet and allergens accumulate. Budget and ETA follow the latest statement."""
    merged = dict(old)
    for key in ("allergens", "diets"):
        values = sorted(set(old.get(key, [])) | set(new.get(key, [])))
        if values:
            merged[key] = values
    for key in ("max_total", "max_eta"):
        if key in new:
            merged[key] = new[key]
    return merged
