# KursiMeter - End-to-End Guide (Architecture, Infra & Plan)

> **Tagline:** *"Every chair has a report card."*  
> **Live App:** [https://kursimeter.vercel.app](https://kursimeter.vercel.app)  
> **Portfolio Redirect:** `https://im-rajat.github.io/KursiMeter/` *(self-contained in `./redirect` + GitHub Actions)*  
> **Monthly Cost:** **₹0/month** *(Vercel Hobby + Supabase Free Mumbai + Cloudflare Turnstile Free + GitHub Free)*  
> **Overview Doc:** [README.md](../README.md)

This single guide covers **everything** about KursiMeter end-to-end - **what it does, how it beats existing sites, how the infrastructure works in plain English, exact dashboard setup, troubleshooting, and what's left to build.**

---

## 1. What exactly KursiMeter is and Why I build it?

> *"I built **KursiMeter** so anyone in India can check and rate the public office they actually deal with - whether that's an MP, MLA, DM, GST office, Police station, or Municipal Corporation. It runs for **₹0/month** on Next.js, TypeScript, Tailwind CSS, Supabase PostgreSQL, Cloudflare Turnstile, and Vercel. Unlike other rating sites, it keeps **verified official facts** (Digital Sansad attendance, questions, debates, and Election Commission affidavits) completely separate from **citizen opinion scores (0.0–5.0)**, tracks **officer tenures** so transfers never wipe history, blocks bots & spam with **Turnstile + salted hashes + velocity alerts**, and generates shareable report cards for WhatsApp and X."*

---

## 2. Restaurant Analogy - Why Every Service Is Needed (₹0 Stack)

| Service | Analogy | What It Actually Does | Monthly Cost |
| :--- | :--- | :--- | :---: |
| **GitHub** | Recipe book & history | Stores our code + publishes the tiny `im-rajat.github.io/KursiMeter/` redirect via GitHub Actions | **₹0** |
| **Vercel** | Building, kitchen & waiters | Builds Next.js, serves SSR web pages (`kursimeter.vercel.app`), runs backend API routes securely | **₹0** *(Hobby)* |
| **Supabase** | Locked storeroom / ledger | Stores **8,463 profiles**, tenures, citizen ratings, helpful votes, reports & moderation queue in PostgreSQL | **₹0** *(Free)* |
| **Cloudflare Turnstile** | Friendly bouncer at the door | Checks whether a voter is a real human (not a bot/IT-cell script) before accepting a rating | **₹0** *(Free)* |
| **Upstash Redis** *(Optional)* | Shared notepad at the door | Syncs rate limits across all Vercel serverless instances (auto-falls back to in-memory if unset) | **₹0** *(Free)* |

---

## 3. System Architecture (As Built)

```mermaid
flowchart TD
    U["Citizen Browser / Mobile (EN / हिन्दी · PWA)"] --> CF["Cloudflare Turnstile (Free Bot Check)"]
    CF --> V["Next.js 15 App Router (Vercel Hobby · bom1 Mumbai)"]
    V --> P["SSR Pages: /, /area/[state]/[district], /state/[code], /profile/[slug], /compare, /who, /rights, /guides, /hierarchy, /elections, /admin"]
    V --> A["API Routes: /api/profiles, /api/profiles/:slug/extra, /api/ratings, /api/activity, /api/reports, /api/submissions, /api/admin/moderation"]
    A --> M["Zod Validation + Upstash-Ready Rate Limit + PII/Profanity Filter"]
    M --> S["Supabase PostgreSQL (ap-south-1 Mumbai · RLS + 10-min Facet Cache)"]
    V --> O["Dynamic Open Graph PNG (next/og) + Canvas PNG Share Cards"]
```

### Database Design (Separating Offices From People)
All 7 tables live in [`sql/schema.sql`](../sql/schema.sql) with **Row Level Security (RLS)** enabled so browsers can never write directly to the database:
- **`locations`** - Reference location metadata.
- **`profiles`** - Elected reps (`MP`, `MLA`, `MLC`, `CORPORATOR`) and permanent offices (`DM`, `GST`, `POLICE`, `MUNICIPAL`), plus `official_record` JSON (source-cited facts) and optional `official_reply`.
- **`tenures`** - Links every profile to specific terms or officer tenures (`2024–2029`, `Permanent Office`) so bureaucrat transfers never wipe office history.
- **`ratings`** - `0.0-5.0` score (`0.5` steps), touched-only `criteria_scores`, up to 3 preset tags, 500-char comment/experience note, `voter_hash`. **Unique `(profile_id, voter_hash)`** means 1 active vote per person per chair (updatable anytime).
- **`rating_replies`** - 1-level replies (`sql/migrations/002_verified_replies.sql`), restricted to **Verified Citizens** via Supabase Auth Email Magic Link (masked public label, PII/profanity filtered).
- **`rating_helpful`** - Upvote tracking for helpful feedback (1 per voter).
- **`reports`** - Independent abuse/spam/doxxing/defamation flags (**3+ independent flags auto-hide a review**).
- **`submission_requests`** - Crowd-submitted *"Add Chair"*, *"Report Transfer"*, and *"Factual Correction"* queue for `/admin` approval.

---

## 4. Infrastructure Setup & Exact Dashboard Steps

### A. Vercel (Hosting + Server APIs)
- **Why:** Built specifically for Next.js, automatic HTTPS, fast Mumbai edge (`bom1`), runs API routes server-side so secret keys never leak to browsers, and generates SSR HTML + Open Graph PNGs.
- **What we configured:**
  1. Imported GitHub repo **`im-Rajat/KursiMeter`** (`main` branch), project name **`kursimeter`** → `https://kursimeter.vercel.app`.
  2. Pinned serverless region to **`bom1` (Mumbai)** in [`vercel.json`](../vercel.json) right next to Supabase `ap-south-1`.
  3. Set **8 required environment variables** (plus 2 optional Upstash vars):
     - `NEXT_PUBLIC_SITE_URL` = `https://kursimeter.vercel.app`
     - `NEXT_PUBLIC_SUPABASE_URL`
     - `NEXT_PUBLIC_SUPABASE_ANON_KEY` *(Publishable key `sb_publishable_...`)*
     - `SUPABASE_SERVICE_ROLE_KEY` *(Secret key `sb_secret_...` - server-only)*
     - `NEXT_PUBLIC_TURNSTILE_SITE_KEY`
     - `TURNSTILE_SECRET_KEY` *(server-only)*
     - `VOTER_HASH_SALT` *(random 64-char hex secret)*
     - `ADMIN_PASSWORD` *(protects `/admin` and `/api/admin/*`)*
     - *(Optional)* `UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN`
- **Gotchas:**
  - Changing any `NEXT_PUBLIC_*` variable requires a **Redeploy**.
  - Vercel Hobby is strictly for **non-commercial / personal / civic** projects.
  - Live health check: visit **`https://kursimeter.vercel.app/api/profiles`** → confirm `"dataSource":"supabase"` and `"totalProfiles":8463`.

### B. Supabase (PostgreSQL Database)
- **Why:** Real relational SQL fits `profiles → tenures → ratings → reports` cleanly; **500 MB free** (no credit card); all 8,463 profiles take ~2–5 MB (~1%), leaving room for **500,000+ citizen votes**; Mumbai (`ap-south-1`) region keeps latency low.
- **What we configured:**
  1. Created project **`KursiMeter`** in **Mumbai (`ap-south-1`)**.
  2. Executed [`sql/schema.sql`](../sql/schema.sql) in **SQL Editor** (tables, indexes, unique constraints, RLS policies).
  3. Used Supabase's **new API key format** (`sb_publishable_...` and `sb_secret_...`; legacy keys retire early 2027).
  4. Ran **`node scripts/import-india.mjs --data-dir "<civic-seed-folder>" --clear-demo`** to insert **8,463 real profiles + 8,463 tenures** (`540` LS MPs, `242` RS MPs, `4,099` MLAs, `414` MLCs, `3,168` District Offices).
  5. Cleaned data directly in Supabase & mirrored in [`scripts/import-india.mjs`](../scripts/import-india.mjs):
     - Normalized duplicate state names → **`37` distinct values** (36 States/UTs + `Nominated`).
     - Fixed **12** double-space district typos.
     - Mapped **70/70 Delhi MLAs** across all 11 official revenue districts + cleaned **44** `"Delhi (NCT)"` labels.
     - Mapped **5 Puducherry MLAs** (`Kadirkamam`, `Kamaraj Nagar`, `Ossudu`, `Thirubuvanai` → `Puducherry`; `Neravy T. R. Pattinam` → `Karaikal`) and normalized **4** `Pondicherry` offices → `Puducherry`.
- **Caching & Performance:** `src/lib/repository.ts` uses 12-row SQL pagination, single-row profile lookups, a **10-minute** lightweight facet cache (cleared on every vote/report), exact-match district filtering, and elected-first sorting.
- **Gotchas:**
  - Free Supabase projects **auto-pause after 7 days** of zero traffic (1 click restores them).
  - Recommended SQL index in SQL Editor: `idx_profiles_record_pct` on `(official_record->>'percentile')` so `Official Record` / `Trending` sorting stays instant under load.

### C. Cloudflare Turnstile (Anti-Bot Protection)
- **Why:** Free, privacy-friendly, no annoying *"click all traffic lights"* puzzles; blocks bot/IT-cell scripts from flooding `0.0` or `5.0` votes.
- **What we configured:**
  1. Created widget **`KursiMeter`** (mode: **Managed**) under **Application security → Turnstile**.
  2. Added hostnames **`localhost`** and **`kursimeter.vercel.app`** under Hostname Management.
  3. Wired Site Key (`NEXT_PUBLIC_TURNSTILE_SITE_KEY`) in `TurnstileWidget.tsx` and Secret Key (`TURNSTILE_SECRET_KEY`) server-side in `POST /api/ratings`.
- **Gotcha:** Always enter domains **without** `https://` prefix in Hostname Management.

### D. GitHub Pages Redirect
- GitHub Pages cannot run Next.js SSR, API routes, or secret keys - so the real app stays on Vercel.
- To keep `https://im-rajat.github.io/KursiMeter/` working without touching `im-Rajat.github.io`:
  - [`redirect/index.html`](../redirect/index.html) redirects straight to `https://kursimeter.vercel.app`.
  - [`.github/workflows/pages-redirect.yml`](../.github/workflows/pages-redirect.yml) publishes **only `./redirect`**.
  - One-time GitHub setting: **`im-Rajat/KursiMeter` → Settings → Pages → Source → `GitHub Actions`**.

---

## 5. Key Features & References

### What KursiMeter Does
- **Covers Elected & Administrative Chairs:** `5,295` elected representatives (`540` LS MPs, `242` RS MPs, `4,099` MLAs, `414` MLCs) and `3,168` permanent district public offices (DM/Collector, GST, Police, Municipal) across `37` normalized States/UTs.
- **Dual Un-Merged Score Axes:** Keeps verified **Official Records** (Digital Sansad attendance, questions, debates, ECI/MyNeta affidavits, and public benchmarks) completely separate from **Citizen Meter** feedback (`0.0` to `5.0`, `0.5` steps, `0.0` valid).
- **Fair Cohorts & Unbiased Scoring:** Ranks **Ministers** and **Legislators** separately, keeps optional sub-criteria unset until touched, and applies Bayesian smoothing with a 5-vote ranking threshold.
- **All-India Discovery & Mobile-First UX:** Free `19,000+` PIN code lookup (India Post API), instant search autocomplete, clickable 36-tile India State & UT map (horizontal swipe row on mobile), exact-match district filtering, elected-first sorting, **2-col mobile / 3-col desktop compact cards**, collapsible mobile filter drawer, sticky mobile bottom nav (`MobileBottomNav`), sticky `Rate (0-5)` bar on profile pages, swipeable quick-rate pills, native phone share sheet (`navigator.share`), `16px` mobile inputs (no iOS auto-zoom), and **`EN / हिन्दी`** toggle.
- **Shareable Pages & Cards:** Dedicated **`/state/[code]`** and **`/area/[state]/[district]`** scorecards, responsive **`/compare`** (up to 3 chairs with `1200×630` PNG & WhatsApp export), single-profile PNG share cards, and dynamic `opengraph-image.tsx` previews.
- **Unified Hero & Civic Tools:** `HeroSpotlightCard` (*In the News* carousel + inline 10-second `0.0–5.0` rating + always-visible quick tags), real-only `LiveActivityStrip`, `/who` civic triage wizard with escalation chains, and installable PWA manifest.
- **Safety, Privacy & Moderation:** Cloudflare Turnstile, salted SHA-256 `voter_hash` (no raw IPs), Upstash Redis-ready distributed rate limiter, English/Hinglish PII & profanity filter, 3-flag auto-hide, `/admin` console with brigading velocity alerts, DPDP Act 2023 `/privacy`, and IT Rules 2021 `/grievance`.

### References & Inspiration
KursiMeter took inspiration from existing open civic transparency efforts in India, including:
- **JanRate** (reference for citizen-friendly district/MP/MLA rating flows)
- **RankYourPolitician** ([`ForPublicOrg/rankyourpolitician`](https://github.com/ForPublicOrg/rankyourpolitician), MIT-licensed open-source seed dataset & dual-axis record transparency concept)

---

## 6. Project Status & Phase Tracker

| Phase | Scope | Status |
| :--- | :--- | :--- |
| **Phase 1 - MVP & Original UI** | Next.js 15 + TypeScript + Tailwind v4, warm editorial palette, `MeterGauge`, split hero, Civic Pulse band, 2-col report cards, dual-axis profile, `0.0–5.0` rating sidebar, Share Card PNG + `opengraph-image.tsx`, `/compare`, `/who`, `/guidelines`, `/privacy`, `/grievance`, `/admin` (`/moderation` redirects), Suggest/Transfer modal | **Done & Live** |
| **Phase 2 - Backend & Integrity** | Supabase PostgreSQL (`sql/schema.sql` + RLS), Turnstile widget + server check, salted SHA-256 `voter_hash`, Upstash Redis-ready distributed rate limiter (in-memory fallback), English/Hinglish PII & profanity filter, 3-flag auto-hide, **Brigading / Velocity Spike Alerts** in `/admin` | **Done & Live** |
| **Phase 2.5 - Real All-India Data** | **8,463 real, source-cited profiles** imported; `37` normalized States/UTs; **70/70 Delhi MLAs** & **Puducherry MLAs** mapped to official districts; exact-match district filtering & elected-first sorting | **Done & Live** |
| **Phase 3 - Growth, SEO & Cold-Start Polish** | `19,000+` PIN lookup (India Post), Google News RSS spotlight (deduplicated), lazy `/api/profiles/[slug]/extra`, handbook pages, `/state/[code]` & **`/area/[state]/[district]`**, `sitemap.ts` (GSC verified), `robots.ts`, `manifest.ts` (PWA), unified **`HeroSpotlightCard`** (In-the-News + inline 10s quick-rate), real-only **`LiveActivityStrip`**, **Compare PNG/WhatsApp export**, **`IndiaStateGrid`** (36-tile map), **`EN / हिन्दी` toggle**, single non-duplicate filter bar, honest cold-start ticker & Public Benchmarks links | **Done & Live** |
| **Phase 4 - Scale & Trust** | Verified Citizen Email Magic Link login + 1-level replies (**built**, run `sql/migrations/002_verified_replies.sql` in Supabase), optional Upstash Redis env vars, remaining state MLA district cleanup (`UP`, `MP`, `Gujarat`), officer tenure population, expanded Hindi + regional languages | **In Progress** |

---

## 7. Remaining Priorities & Troubleshooting

### Next Priorities
1. **Key Rotation & Dashboard Add-ons:**
   - Run **`sql/migrations/002_verified_replies.sql`** in Supabase SQL Editor to raise the comment limit to `500` chars and create `public.rating_replies` (and add `https://kursimeter.vercel.app/**` to Supabase **Authentication -> URL Configuration -> Redirect URLs**).
   - Rotate **`SUPABASE_SERVICE_ROLE_KEY`** (Supabase -> Settings -> API Keys) and **`TURNSTILE_SECRET_KEY`** (Cloudflare -> Turnstile widget settings), then update Vercel + `.env` and **Redeploy**.
   - *(Optional)* Add **`UPSTASH_REDIS_REST_URL`** and **`UPSTASH_REDIS_REST_TOKEN`** in Vercel for persistent cross-instance rate limiting.
   - Enable **GitHub Pages** (`im-Rajat/KursiMeter` → Settings → Pages → Source: `GitHub Actions`) and re-run `pages-redirect.yml`.
   - Create `idx_profiles_record_pct` SQL index in Supabase SQL Editor.
2. **Audit Remaining State MLA Districts:** Clean the remaining MLAs outside Delhi/Puducherry where `district === constituency` (e.g., UP, MP, Gujarat) so every state's district filter is spotless.
3. **Officer Tenure Population:** Gradually fill real current DM/SP/Commissioner/GST officer names via **`Update Current Officer / Transfer`** → `/admin`.
4. **Expand Languages:** Grow `src/lib/i18n.ts` to cover profile details, criteria, tags, and static guides (then Tamil/Telugu/Marathi/Bengali).
5. **Optional Verified Citizen Filter:** Add optional Google / Email OTP via Supabase Auth so users can filter *"All Votes"* vs. *"Verified Local Votes"*.

### Quick Troubleshooting Table

| Symptom | Likely Cause & Fix |
| :--- | :--- |
| `/api/profiles` shows `"dataSource": "local"` | Supabase env vars missing in Vercel (or forgot to **Redeploy** after adding them), or `profiles` table is empty. |
| Rating submit returns `403 Human verification failed` | `kursimeter.vercel.app` missing from Cloudflare Turnstile **Hostname Management**, or `TURNSTILE_SECRET_KEY` mismatch. |
| `/admin` rejects password (`/moderation` redirects here) | Check `ADMIN_PASSWORD` in Vercel Environment Variables. |
| Supabase stops responding after 7 idle days | Free-tier auto-pause - click **Restore** in the Supabase Dashboard. |
| `im-rajat.github.io/KursiMeter/` shows 404 | Confirm **Settings → Pages → Source** = **`GitHub Actions`** on `im-Rajat/KursiMeter` and workflow ran green. |

---

> **Maintenance Rule:** Keep both `README.md` and `docs/GUIDE.md` updated whenever features, routes, env vars, or data mappings change.
