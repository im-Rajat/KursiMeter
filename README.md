# KursiMeter

> **Public Report Card for Every Chair — MP, MLA, DM, GST, Police & Municipal.**

A non-partisan Indian civic rating platform combining **separate Official Records (teal)** with **0.0–5.0 Citizen Ratings (amber)** — built for **₹0** on **Next.js (App Router) + TypeScript + Tailwind CSS + Supabase Free Tier + Vercel Hobby**.

Full architecture & competitive audit: [docs/PLAN.md](./docs/PLAN.md)

---

## What Makes KursiMeter Better
- **Dual Un-Merged Score Axes** — Official Record (source-cited facts) vs. Citizen Rating (opinion), never blended.
- **Covers Both Elected & Public Offices** — MP, MLA, Corporator, DM/Collector, GST Office, Police/SP, Municipal Corporation.
- **Tenure & Transfer Tracking** — Permanent offices keep history even when officers get transferred.
- **Strict 0.0–5.0 Scale (0.5 steps)** — `0.0` explicitly valid, with 11 tappable chips.
- **Zero Default-Bias Sub-Criteria** — Optional criteria stay unset until a voter explicitly scores them.
- **Fair Ranking Guardrails** — Bayesian weighted average + `5+` vote threshold + Ministers separated from backbenchers.
- **Anti-Spam & Safety** — Salted anonymous voter hash (never raw IP), English/Hinglish PII & profanity filter, 3+ flags auto-hide, Cloudflare Turnstile hook ready.
- **Shareable Report Cards** — One-click PNG card download (WhatsApp/X) + dynamic Next.js Open Graph preview images.
- **Civic Triage Wizard (`/who`)** — *"Facing a problem? Find who's actually responsible."* with escalation ladders.
- **Responsive Compare (`/compare`)** — Side-by-side up to 3 chairs with shareable `?slugs=` URLs & floating bottom tray.
- **Light & Dark Mode** — Full theme toggle persisted locally.

---

## Quick Start (Local Phase 1 Demo)

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

- **Phase 1 works with zero env vars** using clearly labeled fictional demo data (`src/lib/seed-data.ts`) persisted locally under `.data/kursimeter-store.json`.
- **Moderation Console:** `/moderation` (default demo password: `kursimeter-demo-admin` — override via `ADMIN_PASSWORD` in `.env.local`).

---

## Free ₹0 Deployment (Phase 2)

1. Push this repo to GitHub (keep GitHub Pages **OFF** on the `KursiMeter` repo).
2. Import into **Vercel Hobby** (free) → live at `https://kursimeter.vercel.app`.
3. Create a free **Supabase** project and run [`sql/schema.sql`](./sql/schema.sql) in the SQL Editor.
4. Set env vars from [`.env.example`](./.env.example) (`VOTER_HASH_SALT`, `ADMIN_PASSWORD`, Supabase keys, Cloudflare Turnstile keys) in Vercel.
5. *(Optional)* Add a tiny redirect page `KursiMeter/index.html` in your `im-Rajat.github.io` repo so `https://im-rajat.github.io/KursiMeter` redirects cleanly to `https://kursimeter.vercel.app`:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta http-equiv="refresh" content="0; url=https://kursimeter.vercel.app" />
    <link rel="canonical" href="https://kursimeter.vercel.app" />
    <title>KursiMeter</title>
    <script>location.replace("https://kursimeter.vercel.app");</script>
  </head>
  <body>
    Redirecting to <a href="https://kursimeter.vercel.app">KursiMeter</a>…
  </body>
</html>
```

---

## Disclaimer
All profiles, scores, and comments in Phase 1 are **fictional demo entries** for testing. Citizen ratings reflect subjective opinions — not official evaluations, legal findings, or election endorsements.

> **Public Report Card for Every Chair — MP, MLA, DM, GST, Police & Municipal.**

A non-partisan Indian civic rating platform combining **separate Official Records (teal)** with **0.0–5.0 Citizen Ratings (amber)** — built for **₹0** on **Next.js (App Router) + TypeScript + Tailwind CSS + Supabase Free Tier + Vercel Hobby**.

Full architecture & competitive audit: [docs/PLAN.md](./docs/PLAN.md)

---

## What Makes KursiMeter Better
- **Dual Un-Merged Score Axes** — Official Record (source-cited facts) vs. Citizen Rating (opinion), never blended.
- **Covers Both Elected & Public Offices** — MP, MLA, Corporator, DM/Collector, GST Office, Police/SP, Municipal Corporation.
- **Tenure & Transfer Tracking** — Permanent offices keep history even when officers get transferred.
- **Strict 0.0–5.0 Scale (0.5 steps)** — `0.0` explicitly valid, with 11 tappable chips.
- **Zero Default-Bias Sub-Criteria** — Optional criteria stay unset until a voter explicitly scores them.
- **Fair Ranking Guardrails** — Bayesian weighted average + `5+` vote threshold + Ministers separated from backbenchers.
- **Anti-Spam & Safety** — Salted anonymous voter hash (never raw IP), English/Hinglish PII & profanity filter, 3+ flags auto-hide, Cloudflare Turnstile hook ready.
- **Shareable Report Cards** — One-click PNG card download (WhatsApp/X) + dynamic Next.js Open Graph preview images.
- **Civic Triage Wizard (`/who`)** — *"Facing a problem? Find who's actually responsible."* with escalation ladders.
- **Responsive Compare (`/compare`)** — Side-by-side up to 3 chairs with shareable `?slugs=` URLs & floating bottom tray.
- **Light & Dark Mode** — Full theme toggle persisted locally.

---

## Quick Start (Local Phase 1 Demo)

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

- **Phase 1 works with zero env vars** using clearly labeled fictional demo data (`src/lib/seed-data.ts`) persisted locally under `.data/kursimeter-store.json`.
- **Moderation Console:** `/moderation` (default demo password: `kursimeter-demo-admin` — override via `ADMIN_PASSWORD` in `.env.local`).

---

## Free ₹0 Deployment (Phase 2)

1. Push this repo to GitHub (keep GitHub Pages **OFF** on the `KursiMeter` repo).
2. Import into **Vercel Hobby** (free) → live at `https://kursimeter.vercel.app`.
3. Create a free **Supabase** project and run [`sql/schema.sql`](./sql/schema.sql) in the SQL Editor.
4. Set env vars from [`.env.example`](./.env.example) (`VOTER_HASH_SALT`, `ADMIN_PASSWORD`, Supabase keys, Cloudflare Turnstile keys) in Vercel.
5. *(Optional)* Add a tiny redirect page `KursiMeter/index.html` in your `im-Rajat.github.io` repo so `https://im-rajat.github.io/KursiMeter` redirects cleanly to `https://kursimeter.vercel.app`:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta http-equiv="refresh" content="0; url=https://kursimeter.vercel.app" />
    <link rel="canonical" href="https://kursimeter.vercel.app" />
    <title>KursiMeter</title>
    <script>location.replace("https://kursimeter.vercel.app");</script>
  </head>
  <body>
    Redirecting to <a href="https://kursimeter.vercel.app">KursiMeter</a>…
  </body>
</html>
```

---

## Disclaimer
All profiles, scores, and comments in Phase 1 are **fictional demo entries** for testing. Citizen ratings reflect subjective opinions — not official evaluations, legal findings, or election endorsements.
