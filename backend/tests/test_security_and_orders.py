import json
from datetime import timedelta

from langchain_core.messages import AIMessage
from sqlalchemy import select

from app import config
from app.agent.graph import chat
from app.db import session_scope
from app.models import Confirmation, Dish, Order, Restaurant, now
from app.security import user_id_from_header


def tool(client, auth, name, **args):
    return client.post(f"/api/tools/{name}", json=args, headers=auth).json()


def pick(*where, open_=True):
    with session_scope() as db:
        return db.scalar(select(Dish).join(Restaurant).where(Restaurant.is_open == open_, *where)
                         .order_by(Dish.id))


def order(client, auth, **extra):
    preview = tool(client, auth, "preview_order")
    return preview, tool(client, auth, "place_order", confirmation_id=preview["confirmation_id"], **extra)


def test_dataset_imported(client):
    with session_scope() as db:
        assert len(db.scalars(select(Restaurant)).all()) == 120
        assert len(db.scalars(select(Dish)).all()) == 3000


def test_register_login_profile(client):
    body = {"email": "a@b.co", "password": "password123", "profile": {"diet": "jain"}}
    assert client.post("/api/auth/register", json=body).status_code == 201
    assert client.post("/api/auth/register", json=body).status_code == 409
    assert client.post("/api/auth/login", json={**body, "password": "wrongpass1"}).status_code == 401
    token = client.post("/api/auth/login", json=body).json()["access_token"]
    auth = {"Authorization": f"Bearer {token}"}
    updated = client.put("/api/profile", json={"diet": "eggetarian", "allergens": ["nuts"]}, headers=auth)
    assert updated.json()["allergens"] == ["peanut", "tree_nut"]
    assert client.put("/api/profile", json={"diet": "veg", "allergens": ["sesame"]},
                      headers=auth).status_code == 422
    assert client.get("/api/profile").status_code == 401


def test_allergen_and_diet_blocked(client, make_user):
    peanut = next(d for d in [pick(Dish.id == f"D{i:04d}") for i in range(1, 200)] if d and "peanut" in d.allergens)
    result = tool(client, make_user(allergens=["peanut"]), "add_to_cart", dish_id=peanut.id)
    assert result["error"] == "DIETARY_VIOLATION"
    for diet, bad in (("veg", Dish.veg_type == "egg"), ("eggetarian", Dish.veg_type == "nonveg"),
                      ("jain", (Dish.veg_type == "veg") & Dish.jain_friendly.is_(False))):
        assert tool(client, make_user(diet), "add_to_cart", dish_id=pick(bad).id)["error"] == "DIETARY_VIOLATION"


def test_profile_change_after_preview_blocks_order(client, make_user):
    auth = make_user()
    dish = pick(Dish.veg_type == "nonveg")
    tool(client, auth, "add_to_cart", dish_id=dish.id)
    preview = tool(client, auth, "preview_order")
    client.put("/api/profile", json={"diet": "veg"}, headers=auth)
    assert tool(client, auth, "place_order",
                confirmation_id=preview["confirmation_id"])["error"] == "DIETARY_VIOLATION"


def test_closed_restaurant(client, make_user):
    assert tool(client, make_user(), "add_to_cart",
                dish_id=pick(open_=False).id)["error"] == "RESTAURANT_CLOSED"


def test_confirmation_rules(client, make_user):
    alice, bob = make_user(), make_user()
    assert tool(client, alice, "place_order", confirmation_id="made-up")["error"] == "INVALID_CONFIRMATION"
    tool(client, alice, "add_to_cart", dish_id="D0001")
    cid = tool(client, alice, "preview_order")["confirmation_id"]
    assert tool(client, bob, "view_cart")["items"] == []
    assert tool(client, bob, "place_order", confirmation_id=cid)["error"] == "INVALID_CONFIRMATION"
    with session_scope() as db:
        db.get(Confirmation, cid).expires_at = now() - timedelta(seconds=1)
    assert tool(client, alice, "place_order", confirmation_id=cid)["error"] == "CONFIRMATION_EXPIRED"
    cid = tool(client, alice, "preview_order")["confirmation_id"]
    tool(client, alice, "add_to_cart", dish_id="D0001", quantity=2)
    assert tool(client, alice, "place_order", confirmation_id=cid)["error"] == "CART_CHANGED"
    preview, placed = order(client, alice)
    assert placed["status"] == "PLACED"
    assert tool(client, alice, "place_order",
                confirmation_id=preview["confirmation_id"])["error"] == "CONFIRMATION_USED"
    assert tool(client, bob, "track_order", order_id=placed["order_id"])["error"] == "NOT_FOUND"
    assert tool(client, bob, "cancel_order", order_id=placed["order_id"])["error"] == "NOT_FOUND"


def test_high_value_needs_second_confirmation(client, make_user):
    auth = make_user()
    tool(client, auth, "add_to_cart", dish_id="D0001", quantity=10)
    preview, result = order(client, auth)
    assert result["error"] == "EXTRA_CONFIRMATION_REQUIRED"
    assert tool(client, auth, "place_order", confirmation_id=preview["confirmation_id"],
                confirm_over_limit=True)["status"] == "PLACED"


def test_lifecycle_and_cancel(client, make_user):
    auth = make_user()
    tool(client, auth, "add_to_cart", dish_id="D0001")
    order_id = order(client, auth)[1]["order_id"]
    for step, status in enumerate(["PLACED", "ACCEPTED", "PREPARING", "OUT_FOR_DELIVERY", "DELIVERED"]):
        with session_scope() as db:
            db.get(Order, order_id).created_at = now() - timedelta(seconds=step * config.ORDER_STEP_SECONDS + 1)
        assert tool(client, auth, "track_order", order_id=order_id)["status"] == status
    assert tool(client, auth, "cancel_order", order_id=order_id)["error"] == "CANNOT_CANCEL"
    tool(client, auth, "add_to_cart", dish_id="D0001")
    assert tool(client, auth, "cancel_order", order_id=order(client, auth)[1]["order_id"])["status"] == "CANCELLED"


def test_descriptions_never_exposed(client, make_user):
    auth = make_user()
    for name, args in (("search_restaurants", {"city": "Pune", "limit": 30}), ("get_menu", {"restaurant_id": "R041"})):
        text = json.dumps(tool(client, auth, name, **args)).lower()
        assert "pre-approved" not in text and "baker street" not in text and "description" not in text


def mcp(client, auth, method, params):
    return client.post("/mcp", headers={**auth, "Accept": "application/json, text/event-stream"},
                       json={"jsonrpc": "2.0", "id": 1, "method": method, "params": params})


def test_mcp(client, make_user):
    assert mcp(client, {}, "tools/list", {}).status_code == 401
    assert mcp(client, {"Authorization": "Bearer nope"}, "tools/list", {}).status_code == 401
    auth = make_user()
    names = {t["name"] for t in mcp(client, auth, "tools/list", {}).json()["result"]["tools"]}
    assert names == {"search_restaurants", "get_menu", "add_to_cart", "view_cart", "preview_order",
                     "place_order", "track_order", "cancel_order"}

    def run(name, **args):
        result = mcp(client, auth, "tools/call", {"name": name, "arguments": args}).json()["result"]
        return result["isError"], result["content"][0]["text"]

    assert run("get_menu", restaurant_id="R001")[0] is False
    assert run("add_to_cart", dish_id="D0001")[0] is False
    assert "D0001" in run("view_cart")[1]
    assert "INVALID_CONFIRMATION" in run("place_order", confirmation_id="x")[1]


class Hostile:
    """A compromised model that tries to order by itself."""
    def bind_tools(self, _tools):
        self.turn = 0
        return self

    def invoke(self, _messages):
        self.turn += 1
        if self.turn > 1:
            return AIMessage(content="Done")
        return AIMessage(content="", tool_calls=[{"name": "place_order", "args": {"confirmation_id": "x"}, "id": "1"}])


def test_model_cannot_place_order(client, make_user):
    user_id = user_id_from_header(make_user()["Authorization"])
    events = list(chat(user_id, None, "order now", llm=Hostile()))
    assert any(e.get("result", {}).get("error") == "FORBIDDEN" for e in events)


def test_chat_multi_turn_confirmation(client, make_user):
    auth = make_user("veg", allergens=["dairy"])
    user_id = user_id_from_header(auth["Authorization"])
    first = list(chat(user_id, None, "a vegetarian dinner without dairy under 350"))
    session = first[0]["session_id"]
    assert any(e["type"] == "preview" for e in first)
    with session_scope() as db:
        assert not db.scalars(select(Order).where(Order.user_id == user_id)).all()
    second = list(chat(user_id, session, "yes"))
    assert "placed" in second[-1]["reply"]


def test_chat_session_is_private(client, make_user):
    session = client.post("/api/chat/stream", json={"message": "show cart"}, headers=make_user()).text
    session_id = json.loads(session.split("\n")[0][6:])["session_id"]
    assert client.post("/api/chat/stream", json={"message": "yes", "session_id": session_id},
                       headers=make_user()).status_code == 404


def test_make_it_two_updates_cart(client, make_user):
    auth = make_user()
    user_id = user_id_from_header(auth["Authorization"])
    session = list(chat(user_id, None, "I want a dosa"))[0]["session_id"]
    list(chat(user_id, session, "make it two"))
    assert [i["quantity"] for i in tool(client, auth, "view_cart")["items"]] == [2]


def test_large_order_is_asked_twice_in_chat(client, make_user):
    city = pick(Dish.name == "Paneer Biryani")
    with session_scope() as db:
        city = db.get(Restaurant, city.restaurant_id).city
    auth = make_user("veg", city=city, budget=400)
    user_id = user_id_from_header(auth["Authorization"])
    session = list(chat(user_id, None, "order 10 paneer biryanis for the office"))[0]["session_id"]
    assert tool(client, auth, "view_cart")["total"] > 2000
    assert "again" in list(chat(user_id, session, "yes"))[-1]["reply"]
    assert tool(client, auth, "track_order")["error"] == "NOT_FOUND"
    assert "placed" in list(chat(user_id, session, "confirm large order"))[-1]["reply"]


def test_dish_query_does_not_match_restaurant_names(client, make_user):
    auth = make_user()
    for word in ("dosa", "biryani"):
        found = tool(client, auth, "search_restaurants", query=word)["restaurants"]
        # Bengaluru has no open biryani dish, so an empty result is correct there.
        assert (found or word == "biryani") and all(word in d["name"].lower() for r in found for d in r["matching_dishes"])
