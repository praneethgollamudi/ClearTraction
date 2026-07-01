# ClearTraction

The AI Growth Operating System for Startups. See [ROADMAP.md](./ROADMAP.md)
for the product vision and what's shipped so far.

## Quick start

```bash
# Terminal 1 — API
cd apps/api
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/uvicorn app.main:app --reload --port 8000

# Terminal 2 — Web
cd apps/web
npm install
npm run dev
```

Open http://localhost:3000.
