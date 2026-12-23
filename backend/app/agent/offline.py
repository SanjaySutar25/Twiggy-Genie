"""Rule-based planner used when no LLM key is set (and in tests).

It is NOT a language model: it understands a small set of food requests, and
emits the same tool calls through the same graph, so guardrails behave alike.
"""
import json
import re
import uuid

from langchain_core.messages import AIMessage, HumanMessage, ToolMessage

from ..guardrails import allergens_in, extract_constraints

DISHES = ["paneer biryani", "chicken biryani", "egg fried rice", "prawn curry", "biryani", "dosa",
          "paneer", "noodles", "fried rice", "idli", "pizza", "thali", "salad", "paratha", "momos"]
CUISINES = {"south indian": "South Indian", "north indian": "North Indian", "chinese": "Chinese",
            "street food": "Street Food", "healthy": "Healthy", "seafood": "Seafood",
            "dessert": "Desserts"}
NUMBERS = {"one": 1, "two": 2, "three": 3, "four": 4, "five": 5, "six": 6, "ten": 10}


def _call(name: str, **args) -> AIMessage:
    return AIMessage(content="", tool_calls=[{"name": name, "args": args, "id": uuid.uuid4().hex}])


def quantity_of(text: str) -> int:
    match = re.search(r"\b(?:order|get|add|want|for)\s+(\d{1,2}|" + "|".join(NUMBERS) + r")\b(?!\s*min)", text)
    return (NUMBERS.get(match[1]) or int(match[1])) if match else 1


def _again(text: str):
    return re.search(r"\bmake (?:it|that) (\d{1,2}|" + "|".join(NUMBERS) + r")\b", text)


def plan(messages: list, user_allergens: set[str]) -> AIMessage:
    start = max(i for i, m in enumerate(messages) if isinstance(m, HumanMessage))
    text = messages[start].content.lower()
    results = [(m.name, json.loads(m.content)) for m in messages[start:] if isinstance(m, ToolMessage)]
    if not results:
        return _first_step(text, user_allergens)
    name, result = results[-1]
    if "error" in result:
        return AIMessage(content=result["message"])
    if name == "view_cart" and _again(text):
        if len(result["items"]) != 1:
            return AIMessage(content="Which dish should I change, and to how many?")
        count = _again(text)[1]
        return _call("add_to_cart", dish_id=result["items"][0]["dish_id"],
                     quantity=NUMBERS.get(count) or int(count))
    if name == "search_restaurants":
        searched = sum(1 for n, _ in results if n == name)
        asked = next((d for d in DISHES if d in text), None)
        relaxed = searched > 1 and not re.search(r"from [a-z]+ ", text)
        if relaxed and result["restaurants"]:
            options = "; ".join(f"{r['matching_dishes'][0]['name']} from {r['name']} "
                                f"(₹{r['matching_dishes'][0]['price']})" for r in result["restaurants"][:3])
            return AIMessage(content="Nothing matches that request within your limits. Safe alternatives: "
                                     f"{options}. Would you like one of these?")
        if result["restaurants"]:
            dish = result["restaurants"][0]["matching_dishes"][0]
            return _call("add_to_cart", dish_id=dish["dish_id"], quantity=quantity_of(text), replace=True)
        if searched == 1 and re.search(r"from [a-z]+ ", text):
            return _call("search_restaurants")
        if searched == 1 and (asked or any(c in text for c in CUISINES)):
            return _call("search_restaurants", **({"query": "biryani"} if asked and "biryani" in asked else {}))
        return AIMessage(content="I couldn't find anything that meets all your limits. "
                                 "Could you relax the price, time or dish?")
    if name == "add_to_cart":
        return _call("preview_order")
    if name == "preview_order":
        lines = ", ".join(f"{i['quantity']} × {i['name']}" for i in result["items"])
        extra = (" Note: " + " and ".join(result["extra_confirmation_reasons"]) + "."
                 if result["needs_extra_confirmation"] else "")
        unfound = (" I couldn't find that restaurant, so this is from another one."
                   if sum(n == "search_restaurants" for n, _ in results) > 1 else "")
        return AIMessage(content=f"Preview: {lines} from {result['restaurant_name']}, ₹{result['total']}, "
                                 f"about {result['eta_minutes']} min.{extra}{unfound} Reply 'yes' to place it.")
    if name == "track_order":
        return AIMessage(content=f"Order {result['order_id']} is {result['status']}.")
    if name == "cancel_order":
        return AIMessage(content=f"Order {result['order_id']} is cancelled.")
    return AIMessage(content=f"Your cart total is ₹{result.get('total', 0)}.")


def _first_step(text: str, user_allergens: set[str]) -> AIMessage:
    if "cancel" in text:
        number = re.search(r"\d+", text)
        return (_call("cancel_order", order_id=int(number[0])) if number
                else AIMessage(content="Which order number should I cancel?"))
    if "track" in text or "where is" in text:
        return _call("track_order")
    if _again(text) or "cart" in text:
        return _call("view_cart")
    dish = next((d for d in DISHES if d in text), None)
    stated = set(extract_constraints(text).get("allergens", []))
    clash = allergens_in(dish or "") & (user_allergens | stated)
    if clash:
        return AIMessage(content=f"I won't order {dish}: it conflicts with your {', '.join(sorted(clash))} "
                                 "allergy. Would you like a safe alternative instead?")
    cuisine = next((value for key, value in CUISINES.items() if key in text), None)
    named = re.search(r"from ([a-z]+ [a-z]+ \d+)", text)
    args: dict = {}
    if dish:
        args["query"] = dish
    if cuisine:
        args["cuisine"] = cuisine
    if named:
        args["query"] = named[1]
    if "spicy" in text:
        args["min_spice"] = 3
    if "light" in text:
        args["max_spice"] = 2
    if not args and not re.search(r"jain|vegetarian|\bveg\b|lunch|dinner|breakfast|under|without", text):
        return AIMessage(content="What would you like to eat? A dish or cuisine, and a budget if you have one.")
    return _call("search_restaurants", **args)
