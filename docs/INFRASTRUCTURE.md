# KursiMeter — Infrastructure & Free-Tier Guide (₹0 Stack)

A plain-English guide to **Vercel**, **Supabase**, **Cloudflare Turnstile**, and **GitHub Pages** — **what each one does, why we chose it, what we set up inside each dashboard, and free-tier limits to watch.**

---

## Quick Analogy (Think of KursiMeter Like a Restaurant)

| Service | Restaurant Analogy | What It Actually Does | Monthly Cost |
| :--- | :--- | :--- | :--- |
| **GitHub** | Recipe book & history | Stores our code + automatically runs the tiny `im-rajat.github.io/KursiMeter` redirect page | **₹0** |
| **Vercel** | The building, kitchen & waiters | Builds Next.js, serves web pages (`kursimeter.vercel.app`), runs backend API code securely | **₹0** *(Hobby)* |
| **Supabase** | The locked storeroom / ledger | Stores all **8,463 profiles**, tenures, citizen ratings, helpful votes, reports & moderation queue in PostgreSQL | **₹0** *(Free)* |
| **Cloudflare Turnstile** | The friendly bouncer at the door | Checks whether a voter is a real human (not a bot/IT-cell script) before accepting a rating | **₹0** *(Free)* |

---

## 1. Vercel (Hosting + Server APIs)

### Why We Chose Vercel
- **Built specifically for Next.js** (zero server config, automatic HTTPS, fast CDN edge in Mumbai/India).
- **Auto-deploys on every `git push` to `main`** — push code, live site updates in ~45 seconds.
- **Runs server-side API routes** (`/api/ratings`, `/api/reports`, `/api/admin/moderation`) so secret keys (`SUPABASE_SERVICE_ROLE_KEY`, `TURNSTILE_SECRET_KEY`, `ADMIN_PASSWORD`) **never** leak to browsers.
- **Generates SEO HTML + dynamic Open Graph preview images** (`/profile/[slug]/opengraph-image`).

### What We Did in Vercel
1. Imported GitHub repo **`im-Rajat/KursiMeter`** (`main` branch).
2. Set **Project Name** to **`kursimeter`** → free live URL **`https://kursimeter.vercel.app`**.
3. Left **Root Directory** = `./`, **Framework Preset** = `Next.js`, and pinned serverless region to **`bom1` (Mumbai)** via [`vercel.json`](../vercel.json) so API calls sit right next to Supabase `ap-south-1`.
4. Added **8 Environment Variables** under **Settings → Environment Variables** *(imported from `.env`)*:
   - `NEXT_PUBLIC_SITE_URL` = `https://kursimeter.vercel.app`
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` *(Supabase Publishable key `sb_publishable_...`)*
   - `SUPABASE_SERVICE_ROLE_KEY` *(Supabase Secret key `sb_secret_...` — server-only)*
   - `NEXT_PUBLIC_TURNSTILE_SITE_KEY`
   - `TURNSTILE_SECRET_KEY` *(server-only)*
   - `VOTER_HASH_SALT` *(random 64-char hex string for anonymous voter hashing)*
   - `ADMIN_PASSWORD` *(your private password for `/moderation`)*

### Limits & Gotchas (₹0 Tier)
- Vercel Hobby is strictly for **non-commercial / personal / civic** projects. If you ever run ads or monetize later, you can move the exact same Next.js code to Cloudflare or a small VPS with zero rewrite.
- **`NEXT_PUBLIC_*` build-time rule:** Changing any `NEXT_PUBLIC_*` variable in Vercel requires a **Redeploy** so the updated value gets bundled into client code.
- Verify it's connected to Supabase by visiting **`https://kursimeter.vercel.app/api/profiles`** → look for **`"dataSource":"supabase"`** and **`"directoryStats":{"totalProfiles":8463,...}`**.

---

## 2. Supabase (PostgreSQL Database)

### Why We Chose Supabase
- **Real relational SQL database (PostgreSQL)** — cleanly connects `profiles → tenures → ratings → reports → submission_requests` (so officer transfers never wipe office history, and `(profile_id, voter_hash)` guarantees 1 active vote per person per chair).
- **Generous Free Tier with NO credit card:** **500 MB** Postgres storage. All 8,463 profiles take only ~2–5 MB (~1%), leaving room for **500,000+ citizen ratings**.
- **Built-in Mumbai (`ap-south-1`) region** for low latency across India.
- **Row Level Security (RLS)** blocks direct public writes to the database; only our Next.js server routes can write after validation & anti-spam checks.
- **Familiar stack:** Same database provider you already use in `Expense-Tracker`.

### What We Did in Supabase
1. Created a new free project named **`KursiMeter`** in **Mumbai (`ap-south-1`)**.
2. Opened **SQL Editor** → pasted and ran [`sql/schema.sql`](../sql/schema.sql) to create all 7 tables, indexes, unique constraints, and RLS policies:
   - `locations`, `profiles`, `tenures`, `ratings`, `rating_helpful`, `reports`, `submission_requests`
3. Copied the **new 2026/2027 API keys** (legacy keys retire early 2027):
   - Project URL from **Settings → Data API** → `NEXT_PUBLIC_SUPABASE_URL`
   - **Publishable key** (`sb_publishable_...`) → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **Secret key** (`sb_secret_...`) → `SUPABASE_SERVICE_ROLE_KEY`
4. Ran **`node scripts/import-india.mjs --data-dir "<civic-seed-folder>" --clear-demo`** (sources: MIT `ForPublicOrg/rankyourpolitician` seed + `sab99r/Indian-States-And-Districts`) to wipe the 16 Phase 1 demo profiles and bulk-insert **8,463 real profiles + 8,463 tenures** (`540` LS MPs, `242` RS MPs, `4,099` MLAs, `414` MLCs, `3,168` District Offices across `792` districts).

### Limits & Gotchas (₹0 Tier)
- **7-Day Pause:** Free Supabase projects auto-pause if they get zero requests for 7 consecutive days. One click resumes them (or add a free weekly uptime ping once launched).
- **Security To-Do:** If you ever paste a `sb_secret_...` key anywhere outside `.env`/Vercel, go to **Supabase → Settings → API Keys** and **rotate it**, then update Vercel & `.env`.
- **Caching:** `src/lib/repository.ts` caches the directory in memory for **5 minutes** (and clears immediately on every new vote/report) so free-tier DB load stays tiny.

---

## 3. Cloudflare Turnstile (Anti-Bot Protection)

### Why We Chose Cloudflare Turnstile
- **100% Free** (no credit card, far nicer UX than Google reCAPTCHA's *"click all traffic lights"* puzzles).
- **Stops automated bots & IT-cell spam scripts** from mass-voting `0.0` or `5.0` on politicians or offices.
- **Privacy-friendly** — aligns with our DPDP Act 2023-friendly, login-less design.

### What We Did in Cloudflare
1. Logged into Cloudflare Dashboard → **Application security → Turnstile** (or `Ctrl+K` → `Turnstile`).
2. Clicked **Add widget** → named it **`KursiMeter`**, mode **Managed**.
3. Added hostnames:
   - `localhost` *(for local testing)*
   - **`kursimeter.vercel.app`** *(add under Hostname Management so live voting passes verification!)*
4. Copied:
   - **Site Key** → `NEXT_PUBLIC_TURNSTILE_SITE_KEY` *(public, used by `TurnstileWidget.tsx`)*
   - **Secret Key** → `TURNSTILE_SECRET_KEY` *(private, verified server-side inside `POST /api/ratings`)*

### Limits & Gotchas
- **Hostname mismatch error:** If Turnstile ever fails on the live site, make sure the exact domain (`kursimeter.vercel.app`, no `https://` prefix) is listed in **Hostname Management**.
- **Local testing:** If `TURNSTILE_SECRET_KEY` is blank locally, our code safely skips the widget so dev works offline too.
- **Security To-Do:** Rotate `TURNSTILE_SECRET_KEY` later if it was ever shared outside `.env`/Vercel.

---

## 4. GitHub Pages Redirect (Optional Clean Portfolio Link)

### Why We Kept It Inside `KursiMeter` (Not `im-Rajat.github.io`)
- GitHub Pages **cannot** run Next.js SSR, API routes, or secret keys — so the real app lives on **Vercel**.
- To make **`https://im-rajat.github.io/KursiMeter/`** work cleanly without touching your `im-Rajat.github.io` repo:
  - [`redirect/index.html`](../redirect/index.html) instantly redirects visitors to `https://kursimeter.vercel.app`.
  - [`.github/workflows/pages-redirect.yml`](../.github/workflows/pages-redirect.yml) deploys **only `./redirect`** to GitHub Pages.
- One-time GitHub setting: **`im-Rajat/KursiMeter` → Settings → Pages → Source → `GitHub Actions`**.

---

## Quick Troubleshooting Checklist

| Symptom | Likely Cause & Fix |
| :--- | :--- |
| `/api/profiles` shows `"dataSource": "local"` instead of `"supabase"` | Supabase env vars missing in Vercel (or forgot to **Redeploy** after adding them), or `profiles` table is empty. |
| Rating submit returns `403 Human verification failed` | `kursimeter.vercel.app` is missing from Cloudflare Turnstile **Hostname Management**, or `TURNSTILE_SECRET_KEY` doesn't match the Site Key. |
| `/moderation` rejects password | Check `ADMIN_PASSWORD` in Vercel Environment Variables (default fallback locally is `kursimeter-demo-admin`). |
| Supabase project stops responding after a week | It auto-paused on the Free Tier — click **Restore** in the Supabase Dashboard. |
| `im-rajat.github.io/KursiMeter/` shows 404 | Confirm **Settings → Pages → Source** is set to **`GitHub Actions`** on the `KursiMeter` repo and the workflow ran green. |

---

## Key Rotation Checklist (Do Once After Testing)
1. **Supabase:** Settings → API Keys → rotate **Secret key** (`sb_secret_...`) → update `SUPABASE_SERVICE_ROLE_KEY` in Vercel & `.env`.
2. **Cloudflare Turnstile:** `KursiMeter` widget → Settings → **Rotate Secret Key** → update `TURNSTILE_SECRET_KEY` in Vercel & `.env`.
3. **Vercel:** Click **Redeploy** after updating variables so the live server picks them up immediately.
