# Koya Talent · Operations Report dashboard

One-page Next.js app for the Koya Week 2 AI Operations Reporting System.
It asks the n8n workflow **Jeremiah — Ops Report** to build a report for a period, then reads the saved report from Supabase on the server.

The workflow, Supabase schema and design notes live in the course workspace: `koya-academy-program/week-2/` (see `LEARNING.md`).

## How it fits together
- `proxy.ts` + `lib/session.ts`: a designed login screen (`app/login`) sets a signed, httpOnly session cookie (HMAC-SHA256, 12 hours). Every other route redirects to `/login` without it; the site returns 503 if the login env vars are unset, so it never falls open. `SHOW_DEMO_CREDENTIALS=true` shows the test login in the corner of the sign-in screen (test deployments only).
- `app/actions.ts`: server action that POSTs `{period, start, end, force}` to the n8n webhook with the `X-Ops-Report-Key` header. The browser never sees the webhook URL or secret.
- `lib/report.ts`: server-only Supabase read of the `reports` table using the secret key (RLS is on with no policies).
- `app/page.tsx`: KPIs, AI summary, risks, actions and data-quality panel.

## Setup
```bash
cp .env.example .env.local   # fill in the values; never commit this file
npm install
npm run dev                  # http://localhost:3000
```

| Variable | What it is |
|---|---|
| `DASHBOARD_USER`, `DASHBOARD_PASSWORD` | Login for the site |
| `SESSION_SECRET` | 32+ random characters that sign the session cookie |
| `SHOW_DEMO_CREDENTIALS` | `true` on test deployments to show the login on the sign-in screen; leave unset otherwise |
| `N8N_WEBHOOK_URL` | Production URL of the n8n webhook |
| `N8N_WEBHOOK_SECRET` | Same value as the n8n Header Auth credential |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase secret key (server only) |

## Deploy
Import this repo into Vercel and add the same eight variables under Project → Settings → Environment Variables.

## Design
Dark-green palette (from the Dokita admin: #023526 / #114e50 / sage), DriPA-style stat cards with tabular figures, Inter throughout for readability, and a 4px corner radius on every box and input. Tokens live in `app/globals.css`.
