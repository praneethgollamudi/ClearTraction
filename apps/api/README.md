# ClearTraction API

FastAPI backend implementing the full ClearTraction roadmap (V1-V8): AI lead
discovery, outreach, content generation, analytics, referrals, experiments,
and the Growth Copilot/Growth Memory recommendation engine.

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
- `OPENAI_API_KEY` — when set, lead qualification, outreach drafts, and
  content generation all use the OpenAI Responses API. When unset,
  ClearTraction falls back to deterministic heuristics/templates so the app
  is fully usable without an API key.
- `CORS_ORIGINS` — comma-separated list of allowed frontend origins.

## Endpoints

**Leads (V1)**
- `POST /leads/import` — upload a CSV (`multipart/form-data`, field `file`)
- `GET /leads` — list leads (`?status=`, `?include_duplicates=`)
- `PATCH /leads/{id}` — update name/company/title/status
- `POST /leads/{id}/qualify`, `POST /leads/qualify-all`
- `DELETE /leads/{id}`

**Campaigns & drafts (V2)**
- `POST /campaigns`, `GET /campaigns`, `PATCH /campaigns/{id}`
- `POST /campaigns/{id}/generate` — draft outreach for a list of lead ids
- `GET /drafts`, `PATCH /drafts/{id}`
- `POST /drafts/{id}/approve`, `/reject`, `/send`

**Content (V3)**
- `POST /content/generate`, `GET /content`, `PATCH /content/{id}`, `DELETE /content/{id}`

**Analytics (V4)**
- `POST /analytics/events` — ingest an event
- `GET /analytics/summary?days=30` — totals, timeseries, by-source/campaign/content

**Growth Copilot (V5)**
- `GET /copilot/insights`

**Referrals (V6)**
- `POST /referrals`, `GET /referrals` (leaderboard)
- `POST /referrals/track` — record a click/signup
- `POST /referrals/reward-rules`, `GET /referrals/reward-rules`

**Experiments (V7)**
- `POST /experiments`, `GET /experiments`
- `PATCH /experiments/{id}/status`, `POST /experiments/{id}/record`
- `DELETE /experiments/{id}`

**Growth Memory (V8)**
- `POST /memory/snapshot` — compute this week's channel/content-type snapshot
- `GET /memory/snapshots`, `GET /memory/trends`

**Demo data**
- `POST /demo/seed` — populate every feature area with realistic sample data
