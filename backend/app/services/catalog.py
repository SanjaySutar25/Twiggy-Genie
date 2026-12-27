"""Restaurant search and menus. Output is an allow-list of fields: no descriptions."""
import math
from datetime import datetime, timedelta, timezone

from sqlalchemy import func, select

from .. import config
from ..guardrails import dish_allergens, limits_for, violations
from ..models import Cart, Dish, Restaurant
from .errors import DomainError
from .profiles import effective_preferences

SPEED_KMH = 25
IST = timezone(timedelta(hours=5, minutes=30))


def is_accepting(restaurant) -> bool:
    if not restaurant.is_open:
        return False
    if not config.ENFORCE_OPEN_HOURS:
        return True
    start, end = restaurant.open_hours.split("-")
    time = datetime.now(IST).strftime("%H:%M")
    return start <= time < end if start < end else time >= start or time < end


def location(db, user, city: str) -> tuple[float, float]:
    """The user's coordinates, else the centre of the city's restaurants."""
    if user.lat is not None and user.lng is not None:
        return user.lat, user.lng
    lat, lng = db.execute(select(func.avg(Restaurant.lat), func.avg(Restaurant.lng))
                          .where(Restaurant.city == (user.city or city))).one()
    if lat is None:
        raise DomainError("NO_LOCATION", "Set a supported city or coordinates in your profile.")
    return float(lat), float(lng)


def travel_minutes(db, user, restaurant) -> int:
    lat, lng = location(db, user, restaurant.city)
    a_lat, a_lng, b_lat, b_lng = map(math.radians, (lat, lng, restaurant.lat, restaurant.lng))
    h = (math.sin((b_lat - a_lat) / 2) ** 2
         + math.cos(a_lat) * math.cos(b_lat) * math.sin((b_lng - a_lng) / 2) ** 2)
    return math.ceil(2 * 6371 * math.asin(math.sqrt(h)) / SPEED_KMH * 60)


def dish_view(dish, travel: int) -> dict:
    return {"dish_id": dish.id, "name": dish.name, "price": dish.price, "veg_type": dish.veg_type,
            "jain_friendly": dish.jain_friendly, "spice_level": dish.spice_level,
            "allergens": sorted(dish_allergens(dish)), "rating": dish.rating,
            "eta_minutes": dish.prep_minutes + travel}


def restaurant_view(r, travel: int) -> dict:
    return {"restaurant_id": r.id, "name": r.name, "city": r.city, "cuisine": r.cuisine,
            "rating": r.rating, "price_band": r.price_band, "is_open": is_accepting(r),
            "travel_minutes": travel}


def search_restaurants(db, user, city: str | None = None, cuisine: str | None = None,
                       query: str | None = None, max_price_band: int | None = None,
                       min_rating: float | None = None, open_only: bool = True,
                       max_eta_minutes: int | None = None, max_dish_price: int | None = None,
                       min_spice: int | None = None, max_spice: int | None = None,
                       limit: int = 10) -> dict:
    constraints = getattr(db.get(Cart, user.id), "constraints", None) or {}
    prefs = effective_preferences(db, user)
    limits = limits_for(user, constraints, db=db)
    city = city or prefs["city"]
    max_eta = min(filter(None, (max_eta_minutes, constraints.get("max_eta"))), default=None)
    max_price = min(filter(None, (max_dish_price, constraints.get("max_total"))), default=None)
    stmt = select(Restaurant).order_by(Restaurant.rating.desc(), Restaurant.id)
    if city:
        stmt = stmt.where(func.lower(Restaurant.city) == city.lower())
    if cuisine:
        stmt = stmt.where(func.lower(Restaurant.cuisine) == cuisine.lower())
    if max_price_band:
        stmt = stmt.where(Restaurant.price_band <= max_price_band)
    if min_rating:
        stmt = stmt.where(Restaurant.rating >= min_rating)
    restaurants = [r for r in db.scalars(stmt) if not open_only or is_accepting(r)]
    words = (query or "").lower().split()
    if words:  # a restaurant name (not a single dish word such as "dosa") restricts the search to it
        phrase = " ".join(words)
        named = [r for r in restaurants
                 if phrase == r.name.lower() or (len(words) > 1 and r.name.lower().startswith(phrase))]
        if named:
            restaurants, words = named, []
    menu: dict[str, list] = {}
    for dish in db.scalars(select(Dish).where(Dish.restaurant_id.in_([r.id for r in restaurants]))):
        menu.setdefault(dish.restaurant_id, []).append(dish)
    results = []
    for r in restaurants:
        travel = travel_minutes(db, user, r)
        dishes = [d for d in menu.get(r.id, [])
                  if not violations(d, limits)
                  and all(w in d.name.lower() for w in words)
                  and (max_price is None or d.price <= max_price)
                  and (max_eta is None or d.prep_minutes + travel <= max_eta)
                  and (min_spice is None or d.spice_level >= min_spice)
                  and (max_spice is None or d.spice_level <= max_spice)]
        if dishes:
            dishes.sort(key=lambda d: (-d.rating, d.price, d.id))
            results.append({**restaurant_view(r, travel),
                            "matching_dishes": [dish_view(d, travel) for d in dishes[:3]]})
    results.sort(key=lambda x: (-x["matching_dishes"][0]["rating"], -x["rating"], x["travel_minutes"]))
    return {"restaurants": results[: max(1, min(limit, 30))], "total_matches": len(results)}


def get_menu(db, user, restaurant_id: str, safe_only: bool = False) -> dict:
    r = db.get(Restaurant, restaurant_id)
    if not r:
        raise DomainError("NOT_FOUND", "No such restaurant.")
    limits = limits_for(user, getattr(db.get(Cart, user.id), "constraints", None) or {}, db=db)
    travel = travel_minutes(db, user, r)
    dishes = []
    for d in db.scalars(select(Dish).where(Dish.restaurant_id == r.id).order_by(Dish.id)):
        problems = violations(d, limits)
        if not (safe_only and problems):
            dishes.append({**dish_view(d, travel), "allowed": not problems, "blocked_because": problems})
    return {"restaurant": restaurant_view(r, travel), "dishes": dishes}
