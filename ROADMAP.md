# ClearTraction

**The AI Growth Operating System for Startups**

Mission: help startups acquire their first 100,000 users using AI.

Instead of opening five different tools (CRM, email platform, analytics,
content planner, A/B testing), a founder opens ClearTraction and sees what to
do next: which leads to review, which content drafts are ready, where signups
dropped, and which channel is outperforming the others.

## North Star Metric

**Weekly Qualified Signups.** Every feature below should ultimately move this
one number.

## Roadmap

- **V1 — AI Lead Discovery** *(shipped)*
  CSV import, AI qualification, lead scoring, duplicate detection, CRM.
- **V2 — AI Outreach**
  Personalized email/LinkedIn drafts, follow-up generation, campaign
  management, human approval before sending.
- **V3 — AI Content**
  Generate LinkedIn/X posts, Reddit answer drafts, blog articles, SEO pages,
  newsletters. One click → review → publish.
- **V4 — Growth Analytics**
  Visitors, signups, activation, paid conversion, CAC, referral and campaign
  performance.
- **V5 — Growth Copilot**
  Actionable recommendations instead of dashboards alone (e.g. "Your FSA
  content converted 18% better than Ethics this week").
- **V6 — Referral Engine**
  Referral links, reward rules, milestone tracking, leaderboards, automated
  nudges.
- **V7 — Experimentation**
  A/B testing for landing pages, email copy, CTAs, pricing, headlines.
- **V8 — Growth Memory**
  The system learns which channels, messaging, and segments work best over
  time, using your own historical data.

## Tech stack

- Frontend: Next.js 15 + TypeScript + Tailwind CSS + shadcn/ui
- Backend: FastAPI
- Database: Postgres (Supabase in production, SQLite for local dev)
- AI: OpenAI Responses API (heuristic fallback when no API key is configured)
- Deployment target: Vercel + Railway + Supabase

## Repo layout

```
apps/
  web/   Next.js frontend (all nav sections; only Leads is functional so far)
  api/   FastAPI backend (V1 Lead Discovery)
```

See `apps/web/README.md` and `apps/api/README.md` for how to run each service.
