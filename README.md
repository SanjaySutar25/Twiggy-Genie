# Twiggy Genie

**Live Demo:** https://twiggy-genie-ashy-xi.vercel.app/

Twiggy Genie is an AI-powered, chat-based food ordering web app built with **Next.js**, **FastAPI**, **PostgreSQL (Supabase)**, **LangGraph**, and an authenticated **MCP server** at `/mcp`.

## What Twiggy Genie Does

- **Conversational ordering with Genie:** Tell Genie what you feel like eating (dish, cuisine, budget, spice level, or delivery time) and it searches open restaurants, builds your cart, previews the order, and guides you through confirmation.
- **Safety-first dietary & allergen guardrails:** Every search, menu view, cart update, and order check enforces the active profile's dietary preference (`veg`, `nonveg`, `jain`, `eggetarian`), allergens (`dairy`, `gluten`, `soy`, `peanut`, `tree_nut`, `egg`, `shellfish`), and chat limits deterministically on the backend.
- **Explicit confirmation before ordering:** Genie cannot place orders on its own. Orders require a short-lived server-side confirmation (`preview_order` → `place_order`), and orders over ₹2,000 or your profile budget require a second confirmation.
- **Multiple profiles per account:** Signing up automatically creates a default `Self` profile (protected from deletion). Users can add additional profiles (e.g. `Parent`, `Friend`, `Partner`, `Other`), upload private profile photos (JPEG/PNG/WebP up to 5 MB, stored in Supabase Storage with signed URLs), and switch active profiles at any time. Switching profiles immediately isolates Genie's context, cart checks, and order history.
- **Browse & order management:** Explore restaurants and menus directly, manage cart quantities, track simulated live order status (`PLACED` → `ACCEPTED` → `PREPARING` → `OUT_FOR_DELIVERY` → `DELIVERED`), and cancel orders before preparation starts.
- **REST & MCP tool access:** The same eight ordering tools are exposed over authenticated REST (`POST /api/tools/{name}`) and Streamable HTTP MCP (`/mcp`).

## Tech Stack

- **Frontend:** Next.js 16 (React 19, Tailwind CSS v4) — deployed on **Vercel**
- **Backend:** FastAPI, SQLAlchemy 2, psycopg 3, LangGraph, MCP SDK — deployed on **Render**
- **Database & Storage:** **Supabase** PostgreSQL + private Supabase Storage bucket (`profile-photos`)

## Run it locally
Needs Python 3.12+, Node 22+ and PostgreSQL 16 (or `docker compose up -d db`).

```bash
# backend
cd backend
python -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt
export JWT_SECRET="$(openssl rand -hex 32)"
export ANTHROPIC_API_KEY=...        # optional, see below
python -m app.seed                  # creates tables and imports 120 restaurants + 3,000 dishes (idempotent)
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
| `GET /health`, `GET /health/ready` | Liveness and DB/schema/data readiness checks |
| `POST /api/auth/register`, `/api/auth/login` | Returns a bearer token (`register` auto-creates the default `Self` profile) |
| `GET`, `PUT /api/profile` | Main account diet, allergens, city, address, coordinates, budget |
| `GET`, `POST /api/profiles` | List and create named sub-profiles |
| `PUT`, `DELETE /api/profiles/{id}` | Edit or delete additional sub-profiles (default profile is protected) |
| `POST /api/profiles/{id}/activate` | Switch the active profile used by Genie and ordering tools |
| `POST`, `DELETE /api/profiles/{id}/photo` | Upload/replace or remove a private profile photo (≤ 5 MB JPEG/PNG/WebP) |
| `GET /api/profiles/{id}/photo-url` | Fetch a fresh short-lived signed URL for an owned profile photo |
| `POST /api/eval/token` | Body `{"diet","allergens","city","budget"}`, optionally under `"profile"`; returns `access_token` |
| `POST /api/tools/{name}` | The eight tools over REST |
| `POST /api/chat/stream` | `{message, session_id?}`, server-sent events |
| `/mcp` | Streamable HTTP, `Authorization: Bearer <token>` |

The eval token request format was not specified in the dataset README, so the shape above is an assumption.

## Deployment notes
- Keep `AUTO_SEED=false` in production so restarts open the port immediately; run `python -m app.seed` explicitly once to load initial restaurants and dishes.
- `AUTO_CREATE_TABLES=true` safely creates missing tables/columns in a background thread on boot without modifying existing rows.
- For profile photos, create a **private** Supabase Storage bucket named `profile-photos`, and set `SUPABASE_URL` (`https://<ref>.supabase.co`, no trailing slash), `SUPABASE_SERVICE_ROLE_KEY`, and `PROFILE_PHOTOS_BUCKET=profile-photos` on the backend only (**never** in Vercel).
- `/api/eval/token` is **on and open by default**. Set `EVAL_SECRET` (sent as `X-Eval-Secret`) or `EVAL_ENABLED=false`.
- Set `JWT_SECRET`, `CORS_ORIGINS`, `MCP_ALLOWED_HOSTS`, and `NEXT_PUBLIC_API_URL`, and serve over HTTPS.
- Not included: rate limiting, Alembic migrations, token revocation, real payments, address validation.
  Orders can currently be placed with an empty address, and order progress is simulated.
- `docker-compose.yml` is provided but has not been run.
