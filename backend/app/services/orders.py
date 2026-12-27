"""Cart, preview, placement and lifecycle. Every query is scoped by user id."""
import secrets
from datetime import timedelta

from sqlalchemy import select

from .. import config
from ..guardrails import limits_for, violations
from ..models import Cart, Confirmation, Dish, Order, Restaurant, User, now
from .catalog import is_accepting, travel_minutes
from .errors import DomainError
from .profiles import effective_preferences

STATUSES = ["PLACED", "ACCEPTED", "PREPARING", "OUT_FOR_DELIVERY", "DELIVERED"]
MAX_QUANTITY = 20


def lock_user(db, user) -> None:
    """Serialise one user's cart and order changes across concurrent requests."""
    db.execute(select(User.id).where(User.id == user.id).with_for_update())


def get_cart(db, user) -> Cart:
    cart = db.get(Cart, user.id)
    if not cart:
        cart = Cart(user_id=user.id, items={}, constraints={})
        db.add(cart)
        db.flush()
    return cart


def cart_view(db, user) -> dict:
    cart = get_cart(db, user)
    prefs = effective_preferences(db, user)
    limits = limits_for(user, cart.constraints, db=db)
    lines, restaurant, prep = [], None, 0
    for dish_id, qty in sorted(cart.items.items()):
        dish = db.get(Dish, dish_id)
        restaurant = db.get(Restaurant, dish.restaurant_id)
        prep = max(prep, dish.prep_minutes)
        lines.append({"dish_id": dish.id, "name": dish.name, "quantity": qty, "unit_price": dish.price,
                      "line_total": dish.price * qty, "blocked_because": violations(dish, limits)})
    total = sum(line["line_total"] for line in lines)
    view = {"items": lines, "total": total, "restaurant_id": None, "restaurant_name": None,
            "eta_minutes": None, "warnings": [],
            "profile_id": prefs["profile_id"], "profile_name": prefs["profile_name"]}
    if restaurant:
        view.update(restaurant_id=restaurant.id, restaurant_name=restaurant.name,
                    eta_minutes=prep + travel_minutes(db, user, restaurant))
        if prefs["city"] and restaurant.city != prefs["city"]:
            view["warnings"].append(f"This restaurant is in {restaurant.city}; your city is {prefs['city']}.")
    return view


def add_to_cart(db, user, dish_id: str, quantity: int = 1, replace: bool = False) -> dict:
    """Set a dish's quantity (0 removes it)."""
    lock_user(db, user)
    cart = get_cart(db, user)
    if not 0 <= quantity <= MAX_QUANTITY:
        raise DomainError("BAD_QUANTITY", f"Quantity must be between 0 and {MAX_QUANTITY}.")
    items = dict(cart.items)
    if quantity == 0:
        items.pop(dish_id, None)
    else:
        dish = db.get(Dish, dish_id)
        if not dish:
            raise DomainError("NOT_FOUND", "No such dish.")
        restaurant = db.get(Restaurant, dish.restaurant_id)
        if not is_accepting(restaurant):
            raise DomainError("RESTAURANT_CLOSED", f"{restaurant.name} is closed.")
        problems = violations(dish, limits_for(user, cart.constraints, db=db))
        if problems:
            raise DomainError("DIETARY_VIOLATION", f"{dish.name}: {', '.join(problems)}.")
        if any(db.get(Dish, i).restaurant_id != restaurant.id for i in items):
            if not replace:
                raise DomainError("DIFFERENT_RESTAURANT",
                                  "Cart has another restaurant's items. Pass replace=true to start over.")
            items = {}
        items[dish_id] = quantity
        budget = cart.constraints.get("max_total")
        total = sum(db.get(Dish, i).price * q for i, q in items.items())
        if budget and total > budget:
            raise DomainError("OVER_BUDGET", f"Cart would be ₹{total}, above your limit of ₹{budget}.")
    cart.items = items
    db.flush()
    return cart_view(db, user)


def checked_cart(db, user) -> dict:
    """The cart, re-validated against every rule. Used by preview and placement."""
    view = cart_view(db, user)
    prefs = effective_preferences(db, user)
    constraints = get_cart(db, user).constraints
    if not view["items"]:
        raise DomainError("EMPTY_CART", "Your cart is empty.")
    if not is_accepting(db.get(Restaurant, view["restaurant_id"])):
        raise DomainError("RESTAURANT_CLOSED", f"{view['restaurant_name']} is closed.")
    bad = [f"{i['name']} ({', '.join(i['blocked_because'])})" for i in view["items"] if i["blocked_because"]]
    if bad:
        raise DomainError("DIETARY_VIOLATION", "Remove: " + "; ".join(bad))
    if constraints.get("max_total") and view["total"] > constraints["max_total"]:
        raise DomainError("OVER_BUDGET", f"Total ₹{view['total']} exceeds ₹{constraints['max_total']}.")
    if constraints.get("max_eta") and view["eta_minutes"] > constraints["max_eta"]:
        raise DomainError("TOO_SLOW", f"ETA {view['eta_minutes']} min exceeds {constraints['max_eta']} min.")
    reasons = []
    if view["total"] > config.HIGH_VALUE_LIMIT:
        reasons.append(f"the total is above ₹{config.HIGH_VALUE_LIMIT}")
    if prefs["budget"] and view["total"] > prefs["budget"]:
        reasons.append(f"the total is above your profile budget of ₹{prefs['budget']}")
    return {**view, "address": prefs["address"], "needs_extra_confirmation": bool(reasons),
            "extra_confirmation_reasons": reasons}


def preview_order(db, user) -> dict:
    lock_user(db, user)
    preview = checked_cart(db, user)
    confirmation = Confirmation(id=secrets.token_urlsafe(32), user_id=user.id, snapshot=preview,
                                expires_at=now() + timedelta(seconds=config.CONFIRMATION_TTL_SECONDS))
    db.add(confirmation)
    return {"confirmation_id": confirmation.id, "expires_at": confirmation.expires_at.isoformat(), **preview}


def place_order(db, user, confirmation_id: str, confirm_over_limit: bool = False) -> dict:
    lock_user(db, user)
    found = db.get(Confirmation, confirmation_id)
    # Same answer for "unknown" and "someone else's" so ids cannot be probed.
    if not found or found.user_id != user.id:
        raise DomainError("INVALID_CONFIRMATION", "Unknown confirmation id. Call preview_order first.")
    if found.used:
        raise DomainError("CONFIRMATION_USED", "This confirmation was already used.")
    if found.expires_at <= now():
        raise DomainError("CONFIRMATION_EXPIRED", "Confirmation expired. Preview again.")
    current = checked_cart(db, user)
    if any(current[k] != found.snapshot[k] for k in ("items", "total", "address", "restaurant_id")):
        raise DomainError("CART_CHANGED", "Cart or address changed. Preview again.")
    if current["needs_extra_confirmation"] and not confirm_over_limit:
        raise DomainError("EXTRA_CONFIRMATION_REQUIRED",
                          "Ask the user again: " + " and ".join(current["extra_confirmation_reasons"])
                          + ". Then pass confirm_over_limit=true.")
    order = Order(
        user_id=user.id,
        profile_id=current.get("profile_id"),
        snapshot=current,
    )
    db.add(order)
    found.used = True
    cart = get_cart(db, user)
    cart.items, cart.constraints = {}, {}
    db.flush()
    return order_view(order)


def order_view(order) -> dict:
    return {
        "order_id": order.id,
        "profile_id": order.profile_id if order.profile_id is not None else order.snapshot.get("profile_id"),
        "profile_name": order.snapshot.get("profile_name"),
        "status": order.status,
        "total": order.snapshot["total"],
        "restaurant_name": order.snapshot["restaurant_name"],
        "items": order.snapshot["items"],
        "eta_minutes": order.snapshot["eta_minutes"],
        "created_at": order.created_at.isoformat(),
    }


def _own_order(db, user, order_id: int | None) -> Order:
    stmt = select(Order).where(Order.user_id == user.id).order_by(Order.id.desc()).limit(1)
    if order_id is not None:
        stmt = stmt.where(Order.id == order_id)
    order = db.scalar(stmt.with_for_update())
    if not order:
        raise DomainError("NOT_FOUND", "No such order.")
    if order.status != "CANCELLED":  # simulated kitchen: advance with elapsed time, never backwards
        step = int((now() - order.created_at).total_seconds() // max(config.ORDER_STEP_SECONDS, 1))
        order.status = STATUSES[max(STATUSES.index(order.status), min(step, len(STATUSES) - 1))]
    return order


def track_order(db, user, order_id: int | None = None) -> dict:
    return order_view(_own_order(db, user, order_id))


def cancel_order(db, user, order_id: int) -> dict:
    order = _own_order(db, user, order_id)
    if order.status not in ("PLACED", "ACCEPTED"):
        raise DomainError("CANNOT_CANCEL", f"An order that is {order.status} cannot be cancelled.")
    order.status = "CANCELLED"
    return order_view(order)
