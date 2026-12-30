# KursiMeter

> **Every chair has a report card.**  
> A non-partisan civic transparency platform where Indian citizens can rate **both elected representatives** (MP, MLA, MLC, Corporator) **and permanent public offices** (DM/Collector, GST Office, Police/SP, Municipal Corporation) on a strict **0.0–5.0 meter** - kept strictly separate from verified public records - hosted for **₹0/month**.

**Live App:** [https://kursimeter.vercel.app](https://kursimeter.vercel.app)  
**Redirect Link:** `https://im-rajat.github.io/KursiMeter/` *(deployed from `./redirect` via GitHub Actions)*  
**Current Dataset:** **8,463 real, source-cited profiles** across **37 States/UTs & 1,118 districts** (`540` Lok Sabha MPs · `242` Rajya Sabha MPs · `4,099` MLAs · `414` MLCs · `3,168` District Offices) - with **70/70 Delhi MLAs** and **Puducherry MLAs** mapped to their official districts.

---

**Full End-to-End Guide (Architecture, Infra & Roadmap):** [docs/GUIDE.md](./docs/GUIDE.md)

## What is KursiMeter?

> *"I built **KursiMeter** so anyone in India can check and rate the public office they actually deal with - whether that's their MP, MLA, DM, GST office, Police, or Municipal Corporation. It runs completely free (₹0/month) using Next.js, TypeScript, Tailwind CSS, Supabase Postgres, Cloudflare Turnstile, and Vercel. Unlike other rating sites, it keeps **official facts** (Digital Sansad attendance, questions, debates, and Election Commission affidavits) completely separate from **citizen opinion scores (0.0–5.0)**, tracks **officer tenures** so transfers never erase history, prevents bots and vote manipulation with **Turnstile + salted hashes + Bayesian math**, and lets people download clean report cards to share on WhatsApp or X."*

---

## Tech Stack & Why Each Choice Was Made

| Layer | Technology | Why We Chose It (₹0 Cost) |
| :--- | :--- | :--- |
| **Frontend + Backend** | **Next.js 15 (App Router) + TypeScript** | One repo for UI, server-rendered SEO pages (so Google ranks searches like *"GST office Noida rating"*), dynamic Open Graph preview images, and secure backend API routes. |
| **Styling & Design** | **Tailwind CSS v4 + Custom Editorial CSS** | Warm paper (`#F6F2EA`), ink (`#171614`), civic vermilion (`#D9480F`), and forest-teal (`#0F766E`) - distinctive from generic blue/dark SaaS templates, with full Light & Dark mode. Zero external font downloads needed. |
| **Database** | **Supabase Free Tier (PostgreSQL, Mumbai `ap-south-1`)** | 500 MB free Postgres DB. All 8,463 profiles take only ~2–5 MB (~1% of the free limit), leaving room for **500,000+ citizen ratings**. Uses Supabase's new `sb_publishable_...` / `sb_secret_...` API keys + Row Level Security (RLS). |
| **Bot & Spam Defense** | **Cloudflare Turnstile (Free) + Salted SHA-256 Hash + Rate Limit (Upstash-ready)** | Blocks bots without annoying image puzzles. Stores only a one-way salted hash of an anonymous HttpOnly cookie + coarsened IP prefix - **never stores raw IP addresses**. `checkRateLimitDistributed` automatically uses **Upstash Redis Free** when env vars are set (otherwise falls back to in-memory). |
| **Validation & Icons** | **Zod + Lucide React** | Zod strictly validates every API request (`0.0-5.0` in `0.5` steps, max 3 tags, max 500-char comment, valid URLs). Lucide provides crisp, lightweight SVG icons. |
| **Hosting & Redirect** | **Vercel Hobby (`bom1` Mumbai) + GitHub Pages Redirect** | Auto-deploys Next.js on every `git push` to `main`. Pinned to **`bom1` (Mumbai)** next to Supabase `ap-south-1` for ultra-low latency. `.github/workflows/pages-redirect.yml` publishes only `./redirect` to `im-rajat.github.io/KursiMeter/`. |
| **Live PIN & News Enrichment** | **India Post API + Google News RSS + Lazy Extra API** | Free `api.postalpincode.in` resolves all **19,000+ Indian PIN codes**. Live **Google News India RSS** surfaces *In the News* chairs & per-neta headlines. On-demand `/api/profiles/[slug]/extra` serves portraits, Minister portfolios, career/terms, CAG audit PDFs, and case-by-case court cases with **0 extra Supabase storage**. |
| **SEO & PWA** | **`/state/[code]` + `/area/[state]/[district]` + `sitemap.ts` + `robots.ts` + `manifest.ts`** | Dedicated SSR state & district scorecard pages, auto-generated XML sitemap indexing all **8,463 profiles**, Google Search Console verified, and installable mobile PWA manifest. |
| **Share Cards** | **HTML5 Canvas (`ShareCardModal` & `CompareShareButton`) + `next/og` (`opengraph-image.tsx`)** | Zero-cost PNG report cards for single profiles **and** side-by-side `/compare` cards for WhatsApp/X + dynamic preview images when pasting any profile link. |
| **i18n (Lightweight)** | **Custom `EN / हिन्दी` Toggle (`src/lib/i18n.ts`)** | Zero-bloat English ↔ Hindi switcher in the navbar translating core nav, hero, filters, quick-rate strip, and state map headers (persisted in `localStorage`). |

> **Why we didn't use static HTML/GitHub Pages alone:** GitHub Pages works great for personal single-user tools (like an expense tracker), but a **public civic platform** needs Google SEO per profile, server-verified Turnstile checks, secret API keys kept off the browser, and dynamic social share cards. Next.js + Vercel + Supabase gives all of that for **₹0**.

---

## How the Whole System Works

```mermaid
flowchart TD
    U["Citizen (Mobile / Desktop)"] --> T["Cloudflare Turnstile (Free Bot Check)"]
    T --> APP["Next.js 15 App Router (Vercel Hobby)"]
    APP --> UI["Pages: Explore, Profile, Area Scorecard, State, Compare, Who Fixes It, Rights, Guides, Structure, Elections, Admin"]
    APP --> API["API Routes (/api/profiles, /api/profiles/:slug/extra, /api/ratings, /api/activity, /api/reports, /api/submissions, /api/search-index, /api/admin/moderation)"]
    API --> SAFE["Zod Validation + Rate Limit + English/Hinglish PII & Profanity Filter"]
    SAFE --> DB["Supabase PostgreSQL (Mumbai · RLS Enabled)"]
    APP --> OG["Dynamic Open Graph PNG (/profile/[slug]/opengraph-image)"]
```

### Data Architecture (Separating Offices From People)
- **`profiles`** - Elected reps (`MP`, `MLA`, `MLC`, `CORPORATOR`) and permanent institutional offices (`DM`, `GST`, `POLICE`, `MUNICIPAL`), plus `official_record` JSON (source-cited facts) and optional `official_reply`.
- **`tenures`** - Links every profile to specific terms or officer tenures (`2024–2029`, `Aug 2025 – Present`, `Permanent Office`) so bureaucrat transfers never wipe an office's past history.
- **`ratings`** - `0.0-5.0` score (`0.5` steps), optional touched-only `criteria_scores` JSON, up to 3 preset tags, 500-char comment/experience note, `voter_hash`. **Unique constraint `(profile_id, voter_hash)`** means 1 active rating per voter per chair (updatable anytime, never duplicates).
- **`rating_replies`** - Optional 1-level replies on reviews (`sql/migrations/002_verified_replies.sql`), restricted to **Verified Citizens** signed in via Supabase Auth Email Magic Link (masked author label, max 300 chars, PII/profanity filtered).
- **`rating_helpful`** - Upvote tracking for helpful citizen feedback (1 per voter).
- **`reports`** - Independent abuse/spam/doxxing/defamation reports. **3+ independent flags automatically hide a review** pending moderation.
- **`submission_requests`** - Crowd-submitted *"Add Chair"*, *"Report Transfer"*, or *"Factual Correction"* queue for admin verification.

*(Full PostgreSQL DDL + Row Level Security policies: [sql/schema.sql](./sql/schema.sql))*

---

## Key Features

1. **Dual Un-Merged Score Axes (Fact vs. Opinion)**
   - **Official Record (Teal):** Digital Sansad attendance, questions, debates, Election Commission/MyNeta Form 26 affidavits, assets, liabilities, education, and declared pending cases - with **source URL + as-of date on every field**. Pending cases are informational only and **never scored**.
   - **Citizen Meter (Semicircular `0.0-5.0` Dial):** Subjective service feedback - never blended into an opaque single number.
2. **Separate Minister & Legislator Cohorts**
   - Union Ministers are exempt from parliamentary attendance & question counts, so KursiMeter ranks **Ministers** and **Legislators** in **separate cohorts** for fair comparisons.
3. **Unbiased Sub-Criteria Scoring**
   - Optional sub-criteria sliders stay **unset until the user actively touches them**, so skipping a criterion never injects a default `3.0` average.
4. **Fair Bayesian Ranking + Minimum Vote Threshold**
   - Formula: `(v / (v + 8)) × R + (8 / (v + 8)) × C`
   - Profiles need **5+ ratings** to enter ranked sorting, preventing a single extreme vote from topping leaderboards.
5. **Original Visual Identity & Clean Discovery**
   - Warm ivory editorial report-card layout with a custom **semicircular SVG `MeterGauge` dial**, split hero featuring the unified **`HeroSpotlightCard`** (*In the News* carousel + live Supabase ratings + always-visible quick tags + inline `0.0-5.0` quick-rating), instant **live search autocomplete dropdown**, real-only **`LiveActivityStrip`** (hidden when 0 votes), 3-card **Civic Pulse** spotlight strip, **single non-duplicate filter bar** (`All` / `Elected` / `Public Offices` + `State / UT`, `District / Constituency`, `Role Category` + removable active chips + one-click sort tabs), exact-match district filtering with **elected-first sorting**, **mobile-first 2-col / desktop 3-col compact report cards** (`Be 1st` / `Early signal`), sticky mobile bottom nav (`MobileBottomNav`), sticky `Rate (0-5)` bar on profile pages, **clickable 36-tile India State & UT Map (`IndiaStateGrid`)**, native phone Share sheet, and full Light/Dark + **`EN / हिन्दी`** mode.
6. **Practical Civic & Sharing Tools**
   - **`/area/[state]/[district]`** - Shareable District Report Card grouping every MP, MLA/MLC & permanent office for a district (e.g. `/area/delhi/east-delhi`).
   - **`/who` (Who Fixes It?)** - Problem-first wizard covering 8 common issues (roads, garbage, land mutation, certificates, GST refunds, FIR refusal, highways, state schemes) with step-by-step **escalation ladders** and official portals.
   - **`/compare`** - Responsive side-by-side comparison of **up to 3 chairs** with live search across all **8,463 profiles**, persistent floating bottom tray, shareable `?slugs=` links, and **1200×630 PNG / WhatsApp comparison card export**.
   - **Independent Public Benchmarks** - Links directly to PRS India, ADR/MyNeta, CSDS–Lokniti, India Today Mood of the Nation, CPGRAMS, CAG Audit Reports & GST Grievance Portal inside the Official Record card (never merged into Citizen Meter).
   - **Privacy, Anti-Brigading & Legal Safety** - DPDP Act 2023-aligned `/privacy`, IT Rules 2021-aligned `/grievance` Right of Reply, `/guidelines` charter, English/Hinglish PII filter (blocks phone numbers, emails, Aadhaar-like 12-digit numbers), password-gated **`/admin`** console (`/moderation` redirects to `/admin`) with **Brigading / Velocity Spike Alerts** (5+ identical `0.0` or `5.0` votes in 60 min), and direct **`Update Current Officer / Transfer`** button on permanent offices.
   - **Comments & Verified Replies** - `500`-char optional comment/experience box with neutral prompts, helpful upvotes, 3-flag auto-hide, and optional **Verified Citizen Email Magic Link** 1-level replies (masked author label).
   - **Shareable Report Cards & PWA** - Download crisp PNG cards for WhatsApp/X right in the browser, automatic dynamic Open Graph preview images, and installable `manifest.webmanifest`.

---

## Live Data Summary & Attribution

Imported into Supabase PostgreSQL via [`scripts/import-india.mjs`](./scripts/import-india.mjs):

| Category | Count | Source |
| :--- | :--- | :--- |
| **Lok Sabha MPs (18th)** | `540` | Digital Sansad, ECI/MyNeta Form 26, Wikidata (CC0) |
| **Rajya Sabha MPs** | `242` | Digital Sansad, ECI/MyNeta, Wikidata (CC0) |
| **Sitting MLAs (Vidhan Sabha)** | `4,099` | State Assemblies, ECI/MyNeta, Wikidata (CC0) |
| **MLCs (Vidhan Parishad)** | `414` | State Councils, ECI/MyNeta, Wikidata (CC0) |
| **District Public Offices** *(DM, GST, Police, Municipal)* | `3,168` (`792 × 4`) | Indian District Directory + `.nic.in`/`.gov.in` portals |
| **Total Live Profiles** | **`8,463`** | **All source-cited** |

**Open-Source Data Attribution:**  
Politician seed records were adapted from the MIT-licensed [`ForPublicOrg/rankyourpolitician`](https://github.com/ForPublicOrg/rankyourpolitician) dataset (citing Election Commission of India / MyNeta affidavits, Digital Sansad, PRS Legislative Research, and Wikidata CC0), and the district list was supplemented with [`sab99r/Indian-States-And-Districts`](https://github.com/sab99r/Indian-States-And-Districts). Individual data sources retain their respective licenses and terms.  
*(PIN code lookup uses India Post's free `api.postalpincode.in` API to resolve all 19,000+ Indian 6-digit PIN codes to District + State automatically, cached in memory.)*

---

## Project Structure

```text
KursiMeter/
├── src/
│   ├── app/
│   │   ├── page.tsx                              # Explore directory (SSR)
│   │   ├── area/[state]/[district]/page.tsx      # Shareable District Report Card (SSR SEO)
│   │   ├── state/[code]/page.tsx                 # State & UT landing pages (SSR SEO)
│   │   ├── profile/[slug]/page.tsx               # Dual-axis profile + rating sidebar
│   │   ├── profile/[slug]/opengraph-image.tsx    # Dynamic OG PNG preview card
│   │   ├── compare/page.tsx                      # Side-by-side compare (up to 3 + PNG export)
│   │   ├── who/page.tsx                          # Civic triage wizard & escalation chains
│   │   ├── rights/, guides/, hierarchy/, elections/, for-leaders/, about/
│   │   ├── guidelines/, privacy/, grievance/     # Charter, DPDP 2023 & IT Rules 2021
│   │   ├── admin/page.tsx                        # Password-gated admin & velocity-alert console
│   │   ├── moderation/page.tsx                   # Redirects to /admin
│   │   ├── manifest.ts, robots.ts, sitemap.ts    # PWA manifest & full XML sitemap
│   │   └── api/                                  # profiles, extra, ratings, activity, reports, submissions, admin
│   ├── components/
│   │   ├── MeterGauge.tsx & AvatarBadge.tsx      # Semicircular SVG dial + portrait/monogram avatar
│   │   ├── DirectoryClient.tsx                   # Split hero, Pulse strip, compact filter bar
│   │   ├── HeroSpotlightCard.tsx                 # Unified In-the-News + 10s quick-rate card
│   │   ├── LiveActivityStrip.tsx                 # Real-only anonymized recent votes ticker
│   │   ├── IndiaStateGrid.tsx                    # Clickable 36-tile India State & UT map
│   │   ├── ProfileCard.tsx                       # Horizontal report-card ticket
│   │   ├── ProfileDetailClient.tsx               # Full scorecard, benchmarks, transfer button
│   │   ├── RatingSidebar.tsx & TurnstileWidget.tsx
│   │   ├── ShareCardModal.tsx & CompareShareButton.tsx
│   │   ├── CompareClient.tsx & CompareTray.tsx
│   │   ├── ModerationClient.tsx                  # Admin queue + brigading velocity alerts
│   │   ├── SuggestModal.tsx, Navbar.tsx, Footer.tsx, AppProvider.tsx
│   └── lib/
│       ├── types.ts, constants.ts, scoring.ts, i18n.ts
│       ├── pincode.ts, trending-news.ts          # India Post PIN lookup & Google News RSS
│       ├── moderation.ts, request-helpers.ts     # PII filter, salted hash, Upstash-ready rate limit
│       ├── supabase-admin.ts, repository.ts      # Live Supabase + local JSON fallback
│       └── seed-data.ts                          # Phase 1 offline fallback seed
├── scripts/
│   ├── seed-supabase.mjs                         # Phase 1 demo seed runner
│   └── import-india.mjs                          # Real All-India 8,463-profile bulk importer
├── sql/schema.sql                                # PostgreSQL schema + RLS policies
├── redirect/index.html                           # GitHub Pages redirect → kursimeter.vercel.app
├── .github/workflows/pages-redirect.yml          # Publishes only ./redirect to GitHub Pages
└── docs/GUIDE.md                                 # Single end-to-end guide (infra, architecture, audit & plan)
```

---

## Local Development

```powershell
# 1. Install dependencies
npm install

# 2. Optional: copy .env.example to .env and fill Supabase + Turnstile keys
#    (Without env vars, the app still runs cleanly on local fallback demo data.)

# 3. Start local dev server
npm run dev
```

Useful scripts:
- `npm run typecheck` - TypeScript check (`tsc --noEmit`)
- `npm run build` - Production Next.js build
- `npm run seed:supabase` - Seed Phase 1 demo profiles (optional)
- `node scripts/import-india.mjs --data-dir "<seed-folder>"` - Import/update real All-India profiles into Supabase (add `--clear-demo` once to remove demo profiles)

---

## Environment Variables (Vercel & Local `.env`)

Never commit `.env` or `.env.local` (both are gitignored). If any secret key is ever pasted in chat or exposed outside `.env`/Vercel, rotate it in the provider dashboard and redeploy.

| Variable | Purpose |
| :--- | :--- |
| `NEXT_PUBLIC_SITE_URL` | `https://kursimeter.vercel.app` (canonical & share URLs) |
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase **Publishable key** (`sb_publishable_...`) |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase **Secret key** (`sb_secret_...`, server-only!) |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Cloudflare Turnstile public site key |
| `TURNSTILE_SECRET_KEY` | Cloudflare Turnstile secret key (server-only!) |
| `VOTER_HASH_SALT` | Random 64-char hex secret for anonymous voter hashing |
| `ADMIN_PASSWORD` | Password protecting `/admin` console & admin APIs |
| `UPSTASH_REDIS_REST_URL` | *(Optional)* Upstash Redis free-tier REST URL for persistent distributed rate limiting |
| `UPSTASH_REDIS_REST_TOKEN` | *(Optional)* Upstash Redis free-tier token (server-only) |

---

## Disclaimer
Citizen ratings represent subjective individual experiences - not official evaluations, legal findings, or election endorsements. Declared pending court cases shown on profiles are informational only, are not convictions, and are never factored into any score.
