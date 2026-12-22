# Doxa HR Platform

Monorepo containing the four parts of the Doxa recruitment platform:

| Folder | Contents |
| --- | --- |
| `ai/` | CV RAG service (`src/ai_agent/`, `main.py`, `pyproject.toml`, `uv.lock`, `README.md`) |
| `agent/` | Assistant / chat API (`app/`, `prompts/`, `tests/`, `docs/`, `AGENTS.md`) |
| `backend/` | FastAPI backend (auth, users, recruitment requests, job profiles, audit) |
| `frontend/` | React + Vite UI |

No `.env` files, API keys, CV PDFs or local Qdrant indexes are included. Copy each
`.env.example` to `.env` and fill in local values; never commit `.env`.

Prerequisites on Windows: Python 3.12 with [uv](https://docs.astral.sh/uv/), Node.js
with npm, and PostgreSQL for the backend.

## 1. `ai/` — CV RAG

Run from `ai/` in PowerShell:

```powershell
cd ai
uv sync
```

Put your CV PDFs (`CV-*.pdf`) in `ai/documents/CVs/` (not included in this repo),
copy `.env.example` to `.env` and set `LLM_API_KEY` / `LLM_MODEL` / `LLM_BASE_URL`.

Build the Qdrant index in `ai/qdrant_storage/`, then run retrieval checks or the demo:

```powershell
uv run python -m ai_agent.ingest
uv run python -m ai_agent.verify_rag
uv run python main.py
```

For a small test index, use `--only CV-0001,CV-0002,CV-0003,CV-0004,CV-0005` and
set `$env:QDRANT_PATH="qdrant_test"`. The embedding model downloads on first use.

## 2. `agent/` — Assistant and chat API

Run from `agent/`:

```powershell
cd agent
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
pip install pytest
```

Copy `.env.example` to `.env` and set `LLM_API_KEY` and `LLM_MODEL` (leave unset to
get a clear `503 model not configured` from the chat API instead of calling a model).

Run the test suite (uses `FakeLLM` and a mock backend):

```powershell
python -m pytest -q
```

Run the chat API on port 8001:

```powershell
python -m uvicorn app.chat_api:app --factory --host 127.0.0.1 --port 8001
```

Optional wiring:

```powershell
$env:DOXA_BACKEND="http"
$env:DOXA_BACKEND_URL="http://127.0.0.1:8000"
$env:DOXA_RAG="on"
```

With `DOXA_RAG=on`, `agent/app/cv_search.py` adds `ai/src` to `sys.path` and uses
`ai/qdrant_storage` as the default index path (build it with `ai/` first).

## 3. `backend/` — FastAPI backend

Requires a local PostgreSQL instance. Create two databases (e.g. `doxa_db` and
`doxa_test`; the test database name must end with `_test`).

```powershell
cd backend
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
pip install -r requirements-dev.txt
```

Copy `.env.example` to `.env`, set `DATABASE_URL`, `TEST_DATABASE_URL` and a strong
`SECRET_KEY`, then apply migrations and start the server:

```powershell
alembic upgrade head
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

Run backend tests with `pytest` (requires `TEST_DATABASE_URL` pointing at a `_test` DB).

## 4. `frontend/` — React UI

```powershell
cd frontend
npm ci
npm run dev
```

Open http://127.0.0.1:5173. The Vite dev server proxies `/api` to
`http://127.0.0.1:8000` (backend) and `/assistant` to `http://127.0.0.1:8001`
(chat API, with the `/assistant` prefix stripped). To produce a production build:

```powershell
npm run build
```

## Docker (all four services on one network)

Docker Compose runs PostgreSQL 17 (`db`), the FastAPI backend (`backend`, migrations
then uvicorn), the chat API (`agent`, port 8001 inside, one worker,
`DOXA_BACKEND=http`), and the built React app served by nginx (`frontend`).
**Only the frontend is published, on `127.0.0.1:5173`**; the database has no
published host port. nginx proxies `/api` to `backend:8000` and `/assistant` to
`agent:8001` (stripping `/assistant`), and serves `index.html` for SPA page routes.
CV search stays off (`DOXA_RAG=off`); `ai/`, `sentence-transformers` and CV data
are not included in any image.

1. Copy `.env.example` to `.env` in the repo root and fill in
   `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, a strong `SECRET_KEY`
   (min 32 chars, min 12 distinct chars), optional `LLM_*` values, and
   `TEST_USER_PASSWORD` (min 12 chars, for the fake test users). `.env` is ignored
   by git and is never copied into any image.

2. Build and start:

```powershell
docker compose up --build -d
```

Open http://127.0.0.1:5173. Backend migrations (`alembic upgrade head`) run
automatically on backend startup.

3. Stop (keep the named database volume):

```powershell
docker compose down
```

4. Create fake manager and HR test users (one-off, **does not run automatically**):

```powershell
docker compose --profile test-users run --rm seed-users
```

This creates `manager.test@example.com` (role `manager`) and
`hr.test@example.com` (role `hr`) using `TEST_USER_PASSWORD` from root `.env`.
It is idempotent: existing accounts are skipped. To also remove the database
volume, add `-v` to `docker compose down -v` (destructive).

To validate the Compose file without starting containers:

```powershell
docker compose config --quiet
```
