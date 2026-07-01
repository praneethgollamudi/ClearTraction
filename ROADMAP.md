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
- **V2 — AI Outreach** *(shipped)*
  Personalized email/LinkedIn drafts, campaign management, human approval
  (approve/reject/send) before anything goes out.
- **V3 — AI Content** *(shipped)*
  Generate LinkedIn/X posts, Reddit answer drafts, blog articles, SEO pages,
  newsletters. One click → review → publish.
- **V4 — Growth Analytics** *(shipped)*
  Visitors, signups, activation, paid conversion, CAC, referral, campaign, and
  content performance, with a 30-day trend chart.
- **V5 — Growth Copilot** *(shipped)*
  Actionable recommendations instead of dashboards alone (e.g. "Your blog
  article content converted 163% better than Reddit answers this week").
- **V6 — Referral Engine** *(shipped)*
  Referral links, reward rules, milestone tracking, leaderboards.
- **V7 — Experimentation** *(shipped)*
  A/B testing for landing pages, email copy, CTAs, pricing, headlines, with
  automatic winner detection.
- **V8 — Growth Memory** *(shipped)*
  Weekly snapshots of channel/content-type performance build a trend history
  that Growth Copilot's recommendations draw on over time.

All eight versions are implemented end-to-end (backend + UI). Use
**Settings → Seed demo data** to populate every page with realistic sample
data in one click.

## Tech stack

- Frontend: Next.js 15 + TypeScript + Tailwind CSS + shadcn/ui
- Backend: FastAPI
- Database: Postgres (Supabase in production, SQLite for local dev)
- AI: OpenAI Responses API (heuristic fallback when no API key is configured)
- Deployment target: Vercel + Railway + Supabase

## Repo layout

```
apps/
  web/   Next.js frontend (Dashboard, Leads, Campaigns, AI Content, Analytics,
         Referrals, Experiments, Growth Copilot, Settings, Team)
  api/   FastAPI backend (V1-V8)
```

See `apps/web/README.md` and `apps/api/README.md` for how to run each service.
