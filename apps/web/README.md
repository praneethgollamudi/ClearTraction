# ClearTraction Web

Next.js 15 + TypeScript + Tailwind CSS + shadcn/ui frontend.

## Run locally

```bash
npm install
npm run dev
```

Requires the API (`apps/api`) running, by default at `http://localhost:8000`.
Copy `.env.example` to `.env.local` to point at a different API URL.

Only **Leads** (V1) is functionally wired up today; the rest of the sidebar
(Campaigns, AI Content, Referrals, Analytics, Experiments, Growth Copilot)
are roadmap placeholders — see `../../ROADMAP.md`.
