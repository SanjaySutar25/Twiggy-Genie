# Architecture

```mermaid
flowchart LR
  UI[Next.js] -->|REST + SSE| API[FastAPI]
  EXT[MCP client] -->|/mcp + bearer| MCP[MCP server]
  API --> AGENT[LangGraph agent]
  API --> TOOLS[tools.call]
  MCP --> TOOLS
  AGENT --> TOOLS
  TOOLS --> SVC[catalog / orders + guardrails] --> DB[(PostgreSQL)]
```

All three entry points use `tools.call(user_id, name, args)`. The user id comes only from the verified token.

## Order safety
1. `preview_order` stores a snapshot under a random confirmation id (10 minute lifetime).
2. `place_order` locks the user row, then checks owner, unused, unexpired, unchanged cart and address,
   and re-runs every rule (open, diet, allergens, budget, ETA).
3. Totals above ₹2,000 or above the profile budget also need `confirm_over_limit=true`.
4. The agent has no `place_order` tool. The server calls it when the user's next message is an explicit yes.

An external MCP client holds the user's token and does call `place_order`, including the over-limit flag.
The server cannot prove a human approved that call; the client is responsible.

## Guardrails
- **Diet and allergens:** profile plus anything said in chat; the stricter rule wins. Unsupported allergy
  names are rejected. Dish names containing prawn, paneer or egg also count as that allergen.
- **Budget:** "under ₹X" said in chat is a hard cap on the cart. The profile budget is a soft cap that
  requires a second confirmation (so an office order can still go through).
- **Prompt injection:** restaurant descriptions are never returned by any tool, so no model sees them.
  No tool can change the delivery address.
- **Closed restaurants:** `is_open=false` blocks add, preview and placement. Set `ENFORCE_OPEN_HOURS=true`
  to also enforce `open_hours` (IST).
- Chat-limit extraction is pattern-based English. Unusual phrasing may be missed; profile allergies always apply.

## Modelling choices
- One restaurant per cart. `add_to_cart` sets a quantity (0 removes).
- ETA = longest prep time + straight-line distance at 25 km/h. Without coordinates, the city centre is used.
- Totals are dish prices only: the dataset has no fees or taxes.
- Cancellation is allowed while PLACED or ACCEPTED. Status advances every `ORDER_STEP_SECONDS`.
- The MCP SDK is pinned below 2.0, whose API differs.
