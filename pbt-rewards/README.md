# Pass the Baton

*Every rep moves you forward.*

A calm, mobile-first web app that helps fitness beginners stay consistent with 2–5 friends. No streaks, no leaderboards, no calorie counts, and no guilt messages.

## Features

- Enter a first name, create a crew, or join via invite link (`?invite=CODE`).
- **Try demo crew** with labelled fictional friends (`Maya`, `Sam`, `Priya`) so one person can test the full loop right away.
- Quick 3-question check-in: **time** (`2 / 10 / 20 min`), **space**, and **energy**.
- Guided one-move-at-a-time workout with timer, **Easier option** toggle, **Skip**, and **Stop**.
- Pass the baton with an optional suggested beginner-safe move and a short cheer.
- **Pass, not today** with zero penalty, plus automatic 24-hour auto-pass.
- Server-side AI workout selector (`/api/suggest-workout`) restricted strictly to our fixed beginner-safe move catalog, with automatic rule-based fallback.

## Run Locally

```bash
npm install
npm run dev
```

Demo mode works immediately with no keys required.

## Accounts & Keys You Must Set Up

### 1. Supabase (database, anonymous auth, RLS)
1. Create a free project at [supabase.com](https://supabase.com).
2. In **Authentication → Sign In / Providers**, enable **Anonymous Sign-Ins**.
3. Open **SQL Editor** and run [`supabase/schema.sql`](./supabase/schema.sql).
4. In **Project Settings → API**, copy:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY` (public anon key — safe for client code)

### 2. Google AI Studio (optional — AI workout picker)
1. Create a key at [aistudio.google.com](https://aistudio.google.com).
2. Save it **only** as a server environment variable:
   - `GEMINI_API_KEY` (never prefix with `VITE_`, never commit to GitHub)
   - Optional: `GEMINI_MODEL` (defaults to `gemini-2.5-flash`)
3. If `GEMINI_API_KEY` is omitted or the API fails, `/api/suggest-workout` automatically returns the deterministic rule-based plan.

### 3. Vercel (public link & serverless function)
1. Push this folder to a GitHub repository (`.env` and `.env.local` are already gitignored).
2. Import the repository at [vercel.com](https://vercel.com) (Vite preset is detected automatically).
3. Add the environment variables in **Settings → Environment Variables**:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `GEMINI_API_KEY` (optional)
4. Deploy. `vercel.json` routes `/api/*` to the serverless function and serves the SPA everywhere else.

## Local Environment Variables

Copy `.env.example` to `.env.local` if you want to connect your Supabase project during local development:

```bash
cp .env.example .env.local
```

## Scripts

- `npm run dev` — start Vite dev server
- `npm run typecheck` — run TypeScript checks
- `npm run build` — typecheck and build production bundle to `dist/`
- `npm run preview` — preview production build locally

## Rewards, streaks & membership (prototype)

- A completed workout awards 20 base points, +2 points per 5 active minutes (up to +20), and a streak bonus of +5 per consecutive active day (capped at +50).
- Only the first completed workout per local calendar day earns points and advances the streak. A missed day resets the current streak. Kindly skipped and auto-passed turns never remove points.
- Reward milestones in the prototype: 500 points (₹100 coffee voucher), 1,000 points (₹250 sports-store voucher), and 2,000 points (₹500 partner gift card).
- The Rewards tab includes Normal, Premium and Pro plan comparison cards. The displayed prices are illustrative planning values; plan selection is only a local UI preview.
- Demo reward balances and redemption requests are stored in browser localStorage. They are not synced between devices or users. Redemption does not issue a real gift card.

### Production work still required

Before public launch, move reward balances, streak calculations, daily award idempotency, reward inventory/redemption, and membership entitlements to authenticated server-side Supabase RPCs or trusted API endpoints. Add payment checkout and verified webhooks for Premium/Pro, and integrate a gift-card fulfilment provider. Never trust client-submitted points, membership tiers, or redemption eligibility.


## Personal activity logging

Users can record their own completed activity from the **Log** tab or the **Add activity** button on Home. The form supports Running, Walking, Cycling, Gym, Yoga, and Other, plus duration, optional distance and calories, activity date, start time, and optional notes. Saved entries appear under **Recent activities** on the Home screen. The dashboard does not create personal workout entries automatically; demo crew events are clearly identified as fictional demo data.

Activity entries and reward progress are currently stored in the browser's local storage for this prototype. Only a saved activity dated today triggers the daily points/streak check, and only the first qualifying activity per day earns the daily reward. GPS route recording, cloud sync across devices, verified activity tracking, live payments, and actual gift-card fulfilment are not connected in this prototype.
