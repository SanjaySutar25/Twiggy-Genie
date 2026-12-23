"""The eight tools. MCP, REST and the agent all go through `call`."""
from .db import session_scope
from .models import User
from .services import catalog, orders
from .services.errors import DomainError

TOOLS = {
    "search_restaurants": catalog.search_restaurants,
    "get_menu": catalog.get_menu,
    "add_to_cart": orders.add_to_cart,
    "view_cart": orders.cart_view,
    "preview_order": orders.preview_order,
    "place_order": orders.place_order,
    "track_order": orders.track_order,
    "cancel_order": orders.cancel_order,
}


def call(user_id: int, name: str, args: dict) -> dict:
    """Run a tool as `user_id`. Identity never comes from tool arguments."""
    with session_scope() as db:
        user = db.get(User, user_id)
        if not user:
            raise DomainError("UNAUTHORIZED", "Unknown user.")
        try:
            return TOOLS[name](db, user, **args)
        except (TypeError, ValueError, KeyError) as exc:
            raise DomainError("BAD_ARGUMENTS", f"Invalid arguments for {name}.") from exc
