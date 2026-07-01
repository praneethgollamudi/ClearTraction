# ClearTraction API

FastAPI backend for V1: AI Lead Discovery (CSV import, AI qualification,
lead scoring, duplicate detection, CRM).

## Run locally

```bash
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/uvicorn app.main:app --reload --port 8000
```

## Configuration

Copy `.env.example` to `.env` and adjust as needed.

- `DATABASE_URL` — defaults to a local SQLite file. Point this at your
  Supabase Postgres connection string in production
  (`postgresql://...`).
- `OPENAI_API_KEY` — when set, leads are qualified with the OpenAI Responses
  API. When unset, ClearTraction falls back to a deterministic heuristic
  scorer so the app is fully usable without an API key.
- `CORS_ORIGINS` — comma-separated list of allowed frontend origins.

## Endpoints

- `POST /leads/import` — upload a CSV (`multipart/form-data`, field `file`)
- `GET /leads` — list leads (`?status=`, `?include_duplicates=`)
- `PATCH /leads/{id}` — update name/company/title/status
- `POST /leads/{id}/qualify` — score a single lead
- `POST /leads/qualify-all` — score all unscored, non-duplicate leads
- `DELETE /leads/{id}`
