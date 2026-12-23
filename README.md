# Twiggy Genie

Chat-based food ordering: FastAPI + PostgreSQL, an MCP server at `/mcp`, a LangGraph agent and a Next.js UI.

## Run it
Needs Python 3.12, Node 22 and PostgreSQL 16 (or `docker compose up -d db`).

```bash
# backend (first start creates tables and imports the dataset)
cd backend
python -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt
export JWT_SECRET="$(openssl rand -hex 32)"
export ANTHROPIC_API_KEY=...        # optional, see below
uvicorn app.main:app --port 8000

# frontend, in a second terminal
cd frontend && npm install && npm run dev     # http://localhost:3000
```

**Without `ANTHROPIC_API_KEY`** Genie uses a rule-based planner (`app/agent/offline.py`). It is not an LLM and
understands only simple requests. **The real-LLM path has not been run against a live model yet.**

## Test and evaluate
```bash
cd backend
python -m pytest -q                   # uses the twiggy_test database, which it wipes
python scripts/evaluate.py            # needs the server running
```
Offline-planner result: **37/40** intents (details in `eval_report.json`). The other three fail because the
dataset has no open restaurant in that city with the requested dish:

| Intent | Request | City |
|---|---|---|
| 5 | 10 paneer biryanis | Pune |
| 15, 29 | chicken biryani for two | Delhi, Pune |

The ₹2,000 flow is covered by a test in a city that does sell paneer biryani.
Some other passes are safe refusals: only 18 of the 40 runs build a cart.

## API
| Endpoint | Purpose |
|---|---|
| `POST /api/auth/register`, `/api/auth/login` | Returns a bearer token |
| `GET`, `PUT /api/profile` | Diet, allergens, city, address, coordinates, budget |
| `POST /api/eval/token` | Body `{"diet","allergens","city","budget"}`, optionally under `"profile"`; returns `access_token` |
| `POST /api/tools/{name}` | The eight tools over REST |
| `POST /api/chat/stream` | `{message, session_id?}`, server-sent events |
| `/mcp` | Streamable HTTP, `Authorization: Bearer <token>` |

The eval token request format was not specified in the dataset README, so the shape above is an assumption.

## Before deploying
- `/api/eval/token` is **on and open by default**. Set `EVAL_SECRET` (sent as `X-Eval-Secret`) or `EVAL_ENABLED=false`.
- Set `JWT_SECRET`, `CORS_ORIGINS`, `MCP_ALLOWED_HOSTS` and `NEXT_PUBLIC_API_URL`, and serve over HTTPS.
- Not included: rate limiting, database migrations, token revocation, payments, address validation.
  Orders can currently be placed with an empty address, and order progress is simulated.
- `docker-compose.yml` is provided but has not been run.
