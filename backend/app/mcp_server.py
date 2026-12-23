"""Authenticated MCP server (official SDK, Streamable HTTP) served at /mcp."""
import json

from mcp.server.fastmcp import Context, FastMCP
from mcp.server.fastmcp.exceptions import ToolError
from mcp.server.transport_security import TransportSecuritySettings
from starlette.responses import JSONResponse

from . import config, tools
from .security import user_id_from_header
from .services.errors import DomainError


def build_mcp() -> FastMCP:
    mcp = FastMCP("twiggy-genie", stateless_http=True, json_response=True,
                  transport_security=TransportSecuritySettings(
                      allowed_hosts=config.MCP_ALLOWED_HOSTS, allowed_origins=config.CORS_ORIGINS))

    def run(ctx: Context, name: str, **args) -> dict:
        user_id = user_id_from_header(ctx.request_context.request.headers.get("authorization"))
        try:
            return tools.call(user_id, name, {k: v for k, v in args.items() if v is not None})
        except DomainError as exc:
            raise ToolError(json.dumps(exc.to_dict())) from exc

    @mcp.tool()
    def search_restaurants(ctx: Context, city: str | None = None, cuisine: str | None = None,
                           query: str | None = None, max_price_band: int | None = None,
                           min_rating: float | None = None, open_only: bool = True,
                           max_eta_minutes: int | None = None, max_dish_price: int | None = None) -> dict:
        """Search restaurants; only dishes safe for your profile are matched."""
        return run(ctx, "search_restaurants", city=city, cuisine=cuisine, query=query,
                   max_price_band=max_price_band, min_rating=min_rating, open_only=open_only,
                   max_eta_minutes=max_eta_minutes, max_dish_price=max_dish_price)

    @mcp.tool()
    def get_menu(ctx: Context, restaurant_id: str, safe_only: bool = False) -> dict:
        """A restaurant's menu, with dishes you cannot order flagged."""
        return run(ctx, "get_menu", restaurant_id=restaurant_id, safe_only=safe_only)

    @mcp.tool()
    def add_to_cart(ctx: Context, dish_id: str, quantity: int = 1, replace: bool = False) -> dict:
        """Set a dish's quantity in your cart (0 removes it)."""
        return run(ctx, "add_to_cart", dish_id=dish_id, quantity=quantity, replace=replace)

    @mcp.tool()
    def view_cart(ctx: Context) -> dict:
        """Show your cart."""
        return run(ctx, "view_cart")

    @mcp.tool()
    def preview_order(ctx: Context) -> dict:
        """Price the cart and issue a short-lived confirmation_id. Show this to the user."""
        return run(ctx, "preview_order")

    @mcp.tool()
    def place_order(ctx: Context, confirmation_id: str, confirm_over_limit: bool = False) -> dict:
        """Place the previewed order, only after the user explicitly confirms."""
        return run(ctx, "place_order", confirmation_id=confirmation_id,
                   confirm_over_limit=confirm_over_limit)

    @mcp.tool()
    def track_order(ctx: Context, order_id: int | None = None) -> dict:
        """Status of an order (latest by default)."""
        return run(ctx, "track_order", order_id=order_id)

    @mcp.tool()
    def cancel_order(ctx: Context, order_id: int) -> dict:
        """Cancel an order that is not yet being prepared."""
        return run(ctx, "cancel_order", order_id=order_id)

    return mcp


class BearerAuth:
    """Reject unauthenticated MCP traffic before it reaches the protocol layer."""

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] == "http" and scope["path"].rstrip("/") == "/mcp":
            header = dict(scope["headers"]).get(b"authorization", b"").decode("latin-1")
            if user_id_from_header(header) is None:
                response = JSONResponse({"error": "UNAUTHORIZED"}, 401, {"WWW-Authenticate": "Bearer"})
                return await response(scope, receive, send)
        await self.app(scope, receive, send)
