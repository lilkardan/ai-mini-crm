# AI Mini-CRM

A small-business CRM with a built-in AI analyst. Track orders, see the numbers that matter, import data from Excel/CSV and ask questions about your business in plain language.

**Stack:** Next.js 16 (App Router, Server Actions) · TypeScript · Tailwind CSS v4 · Supabase (Auth + Postgres + Row-Level Security) · Anthropic Claude API (streaming)

## Features

- **Auth:** email + password via Supabase, plus a one-click demo account
- **Orders:** create, change status (New → In progress → Shipped → Completed / Cancelled), delete, filter by status
- **Dashboard:** revenue, order count, average order value, open and overdue orders, revenue by month
- **Excel/CSV import:** auto-detects `,` or `;` delimiters, EU/US number formats and common column names
- **Ask AI:** Claude answers questions about the signed-in user's orders, with streamed replies, in any language
- **Security:** every query runs under the user's session, and Postgres RLS guarantees users only see their own rows. The API key stays on the server.

## Project structure

```
app/
  page.tsx               landing page
  login/                 sign in / sign up / demo (server actions)
  dashboard/page.tsx     KPIs, chart, orders table
  dashboard/actions.ts   CRUD, CSV import, sample data (server actions)
  api/ask/route.ts       Claude streaming endpoint
components/              client components (AI chat, CSV import, order controls)
lib/                     Supabase client, types, sample data
proxy.ts                 session refresh + route protection
supabase/schema.sql      table + RLS policy
```

## Run it yourself

1. Create a Supabase project and run `supabase/schema.sql` in **SQL Editor**.
2. Copy `.env.example` to `.env.local` and fill in the Supabase URL, the anon key (Project Settings → API) and `ANTHROPIC_API_KEY`.
3. Optional demo account: in Supabase **Authentication → Users → Add user** (tick *Auto confirm*), then set `DEMO_EMAIL` / `DEMO_PASSWORD`.
4. `npm install && npm run dev`, then open http://localhost:3000.

Deploy: import the repo on Vercel and add the same environment variables.

A sample file to test the import is in `public/sample-orders.csv`.
