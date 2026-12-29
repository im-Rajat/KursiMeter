# KursiMeter — Project Plan

> **Tagline:** *"Public Report Card for Every Chair — MP, MLA, DM, GST & More."*

---

## Core Product Design

1. **Two Entity Types (Office vs. Tenure)**
   - **Elected Representatives** (`MP`, `MLA`, `MLC`, `Municipal Councillor`, `Sarpanch`) — tied to a constituency and election term.
   - **Government Offices & Administrative Posts** (`DM / Collector`, `SDM`, `GST Officer / Ward Office`, `Police Station / SHO`, `Municipal Office`, `Electricity / Water Dept`, `Tehsil`) — tied to an office/location **and** the current officer's tenure so transfers never wipe historical data.
2. **0–5 Rating Scale with Role-Specific Sub-Criteria**
   - Whole or half-step `0` to `5` (`0` = complete failure / zero accountability).
   - *Elected*: Accessibility, Local Work & Infrastructure, Responsiveness, Transparency, Fund Utilization.
   - *Administrative (DM / GST / Police / etc.)*: Service Speed, Fair Treatment / Zero Harassment, Process Clarity, Grievance Resolution, Accessibility.
3. **Role Explainer Badge**
   - *"What can this office actually do?"* tooltip so citizens rate officials within their actual powers.
4. **Search & Geo Drill-Down**
   - `State → District → Constituency / Ward → Pincode` plus category chips (`All`, `MP`, `MLA`, `DM`, `GST`, `Police`, `Municipal`).
5. **Dual Score View**
   - Show **Citizen Rating (0–5)** separately from **Verified Public Data** (term dates, office address, official portal link, affidavit/fund links).
6. **Shareable Report Card**
   - One-click WhatsApp / X share-card preview for every office/official (people share report cards, not raw links).

---

## Recommended Tech Stack

| Layer | Choice | Notes |
| :--- | :--- | :--- |
| **Frontend + Backend** | Next.js (App Router) + TypeScript + Tailwind CSS | SSR/SEO + API routes in one repo. |
| **Database** | PostgreSQL via Supabase or Neon | Free tier; Phase 1 can start local-first (JSON/SQLite) before swapping in Postgres. |
| **ORM** | Prisma or Drizzle ORM | Type-safe schema & migrations. |
| **Anti-Spam / Auth** | Cloudflare Turnstile + Upstash Redis + optional Supabase Auth | Starts login-less; optional Google / Email / Phone OTP later for *"Verified Citizen"* filter. |
| **Hosting** | Vercel | Zero-config Next.js deploys & preview URLs. |
| **i18n (Later)** | `next-intl` | English + Hindi first, then regional languages. |

Starting cost: **\$0/month** on free tiers until traffic scales.

---

## System Architecture

```mermaid
flowchart TD
    U["Citizen Browser or Mobile"] --> CF["Cloudflare Turnstile + Edge Rate Limit"]
    CF --> APP["Next.js App Router (Vercel)"]
    APP --> UI["SSR Pages: Home, Directory, Office Profile, Compare"]
    APP --> API["API Route Handlers (/api/officials, /api/ratings, /api/reports)"]
    API --> MOD["Validation + Profanity/PII Filter + Anti-Brigading Checks"]
    MOD --> DB["PostgreSQL (Supabase or Neon)"]
    API --> REDIS["Upstash Redis (Rate Limits + Cached Aggregates)"]
    MOD --> ADMIN["Moderation Queue (Admin Panel)"]
```

---

## Database Schema (PostgreSQL Target)

- **`locations`**: `id`, `state`, `district`, `city`, `pincode`, `parliamentary_constituency`, `assembly_constituency`
- **`offices`**: `id`, `slug`, `category` (`MP | MLA | DM | GST | POLICE | MUNICIPAL | OTHER`), `title`, `location_id`, `address`, `official_url`, `jurisdiction_note`
- **`officials`**: `id`, `full_name`, `photo_url` *(optional)*, `party` *(elected only)*, `is_demo` *(bool)*
- **`tenures`**: `id`, `office_id`, `official_id`, `start_date`, `end_date` *(null = current)*, `source_url`
- **`ratings`**: `id`, `tenure_id`, `office_id`, `overall_score` (`0`–`5`), `criteria_scores` (`JSONB`), `voter_hash` *(salted SHA-256 — never raw IP)*, `user_id` *(nullable)*, `review_text`, `visit_month`, `service_tag`, `status` (`published | flagged | hidden`), `created_at`, `updated_at`
  - **Unique constraint**: `(tenure_id, voter_hash)` — one active rating per voter per tenure (updatable anytime).
- **`office_stats`**: `office_id`, `tenure_id`, `rating_count`, `avg_score`, `bayesian_score`, `score_distribution` (`0`–`5`), `criteria_averages`, `updated_at`
- **`reports`**: `id`, `rating_id`, `reason` (`abuse | defamation | spam | doxxing | wrong_office`), `notes`, `status`, `created_at`
- **`submission_requests`**: Crowd-suggested missing offices/officials or officer transfer updates for admin review.

---

## Planned API Endpoints

| Endpoint | Method | Purpose |
| :--- | :--- | :--- |
| `/api/locations` | `GET` | Autocomplete State / District / Constituency / Pincode |
| `/api/offices` | `GET` | Search & filter by location, category, pincode, sort order |
| `/api/offices/[slug]` | `GET` | Office details, current/past tenures, histogram, reviews |
| `/api/ratings` | `POST` | Validate `0–5`, Turnstile + rate limit, text filter, upsert by `(tenure_id, voter_hash)` |
| `/api/reports` | `POST` | Flag abusive, defamatory, or spam reviews |
| `/api/submissions` | `POST` | Suggest missing office/official or report transfer |
| `/api/admin/*` | `GET/PATCH` | Protected moderation queue |

---

## Guardrails & Fair Ranking

1. **Bayesian Weighted Average**: `(v / (v + m)) * R + (m / (v + m)) * C` (e.g., `m = 10`) so 1 five-star vote does not outrank 500 strong ratings. Always show *"Based on X ratings"*.
2. **Anti-Brigading**: Turnstile + rate limits + salted `voter_hash` + velocity spike alerts; optional *"Verified Local"* tier later.
3. **Privacy & Legal Safety**: Rate offices/public-service experiences, strip/block phone numbers, addresses, slurs, and doxxing; provide Flag/Report, Right-of-Reply/Correction link, and clear disclaimer (*"User-submitted opinions, not verified findings"*). Never store raw IPs.
4. **Demo-First Data**: Seed Phase 1 with clearly labeled fictional/demo records before importing real public datasets (ECI/MyNeta, LGD, GST/state portals) in stages.

---

## Naming Decision

- **Chosen:** `KursiMeter` (fresh in prior search; covers both netas and bureaucrats; shareable & memorable).
- **Rejected:** `NetaScore` (already exists: `netascore.co.in`, `netascore100.in`; only covers politicians), `public-servents` (typo + flat branding), `JanRate` / `CivicScore` / `CivicPulse` / `KaamCard` (already exist).

*(Double-check exact `.in` / `.com` domain availability and trademark registry before public launch.)*

---

## Phased Roadmap

1. **Phase 1 — Working MVP**
   - Next.js + TypeScript + Tailwind CSS responsive UI
   - Home search (`State / District / Pincode / Role`), directory + filters, office detail page with `0–5` multi-criteria rating form, distribution histogram, shareable report-card preview, Flag/Report modal, *"Suggest an Office / Report Transfer"* form
   - Local-first persistence with clearly labeled fictional demo data
2. **Phase 2 — Production Backend & Integrity**
   - Supabase/Neon PostgreSQL + Drizzle/Prisma migrations
   - Cloudflare Turnstile + Upstash Redis rate limiting + salted `voter_hash` upsert
   - Automated PII/profanity filter + Admin Moderation queue
   - Deploy to Vercel
3. **Phase 3 — Real Data Rollout & Trust**
   - Import LGD location/pincode dataset + pilot district/state offices
   - Live *"Report a Transfer / Update Officer"* workflow
   - Optional Google / OTP login for *"Verified Citizen"* filter + Bayesian ranking toggle
   - Hindi + regional languages via `next-intl`

---

## Live JanRate Inspection Findings

- **How JanRate Built All 7,820 Profiles:**
  - `543` Lok Sabha MPs + `4,121` Sitting MLAs + `3,156` Public Offices (`789` districts × `4` offices each: DM/Collector, State & Central GST Office, SP/Commissioner of Police, Municipal Corp/Nagar Palika).
  - Public offices are **institutional only** (`Permanent Office`, no individual officer names, no transfer/tenure tracking, district-wide coverage with empty `pinCodes`).
- **Rating Flow (Sticky Right Sidebar, Login-Less):**
  - `0.0–5.0` scale in `0.5` steps (range slider + 11 tappable step buttons; `0.0` explicitly valid).
  - 4 role-specific sub-criteria (defaulted to `3.0` — **fix this bias in KursiMeter** by leaving sub-criteria unset/optional until touched).
  - Up to `3/3` preset positive/critical tags (MP, MLA/Corporator, and Public Office rubrics — Municipal adds cleanliness/waterlogging pair; DM adds Jan Sunwai/land-revenue pair).
  - Optional 300-char experience note; no CAPTCHA/Turnstile widget visible on the form.
- **Standout UX to Borrow:**
  - Dual score (`Weighted Score` ring + `Raw Avg` + rating count + `recent trend` delta)
  - `0★–5★` horizontal histogram including `0★` as a distinct bucket
  - Persistent floating bottom `Compare` tray (`?slugs=a,b,c`, max 3, local quick presets)
  - Clickable Jurisdiction PINs + hero quick-try PIN chips
  - 4-part `/guidelines` charter (English + Hinglish PII/profanity filter, **3+ independent flags auto-hide**, `.gov.in`/`.nic.in` Right-of-Reply box)
- **Where KursiMeter Can Beat JanRate:**
  1. Leave sub-criteria **unset/optional** until touched (avoid JanRate's default-`3.0` average bias).
  2. Add **optional Officer Tenure / Transfer tracking** on top of permanent district offices.
  3. Add **visible anti-brigading** (Cloudflare Turnstile Free + optional Verified Citizen tier) — JanRate's Varanasi MP histogram is heavily polarized (`44% 5★` / `29% 0★`) with national-politics comments.
  4. Prompt for **local constituency/service experience only** + add **"What can this office actually do?"** explainer.
  5. Add **one-click WhatsApp / X Shareable Report Card** + fix 3-column Compare horizontal clipping on ~1480px laptops + paginate reviews cleanly.
  6. Keep it **₹0 forever** (GitHub Pages + Supabase Free, or Next.js + Vercel Hobby Free + Supabase Free).

---

## Live RankYourPolitician Inspection Findings

- **Scale & Scope:** `5,295` leaders shown on homepage (`5,501` entries in `/search-index.json` across `4,319` areas, `624` districts, `36` States/UTs). Covers Lok Sabha/Rajya Sabha MPs, MLAs, MLCs, Mayors, Ministers — **appointed bureaucrats (`6` DMs, `4` SPs, `56` Municipal Commissioners; zero GST)** are strictly **info-only / unrated**.
- **Best Architecture Pattern (Hybrid Static + Dynamic):**
  - Static cached `search-index.json` (`max-age=3600`) powers instant client-side search & geo drill-down (`India → State → District/Constituency → Person`).
  - Dynamic voting APIs (`/api/ratings?top=10`, `/api/vote?politicianId=...`).
  - Open source (`ForPublicOrg/rankyourpolitician`) — cites **Digital Sansad**, **MyNeta/ADR (Form 26)**, **ECI**, **Wikidata**, and **CAG**.
- **Two Un-Merged Axes (Color-Coded):**
  - **Teal = Official Record** (Attendance, Questions, Debates, Assets, Loans, Declared Court Cases — never blended with opinion, court cases never scored, *"See all sources"* per field).
  - **Amber = Citizen Rating** (`0–5` segmented buttons, login-less + **Cloudflare Turnstile** + rotating salted IP/device hash, `0–5` histogram + **Confidence badge**).
- **Standout Extras:** Interactive SVG India map + mini constituency map, **"Facing a problem? Find who's responsible"** triage wizard (`/who`), **bureaucracy escalation chain** (`Patwari → RI → Tehsildar → SDM → DM → Div. Commissioner`), DPDP Act 2023 `/privacy`, IT Rules 2021 `/grievance` (24h ack / 15-day SLA).
- **Flaws / Gaps KursiMeter Will Fix:**
  1. **No bureaucrat/office ratings** (info-only, no GST/district offices rating).
  2. **No PIN code lookup** and **no Compare page** (`/compare` is 404).
  3. **No text reviews, no preset tags, no generated Share Card PNG/SVG.**
  4. **Ministers dominate Top Performers** (1-metric floor beats 3-metric backbenchers — separate Ministers vs Backbenchers into distinct cohorts).
  5. **Small-N leaderboard pollution** (`5.0 · 1 rating` and `0.0 · 3 ratings` appear on rankings — enforce minimum vote threshold before ranking!).
  6. **Hotlinked Wikimedia avatars** fail/crop inconsistently (use clean initials/icon avatars at ₹0 or cached thumbnails).

---

## The Winning KursiMeter Blueprint (Best of Both, Zero Gaps, ₹0 Cost)

| Feature | JanRate | RankYourPolitician | **KursiMeter (Target)** |
| :--- | :---: | :---: | :---: |
| **MPs + MLAs** | Yes (`4,664`) | Yes (`5,295+`) | **Yes** |
| **Rate Public Offices (DM, GST, Police, Municipal)** | Yes (`3,156`, permanent) | No (info-only, 66) | **Yes (permanent office + optional tenure history)** |
| **0–5 Scale (incl. 0)** | Yes (`0.5` steps) | Yes (whole `0–5`) | **Yes (`0.5` steps + tappable chips)** |
| **Sub-criteria + Preset Tags** | Yes (default `3.0` bias!) | No | **Yes (unset until touched — zero bias!)** |
| **Verified Official Record Axis** | Minimal | Yes (teal vs amber) | **Yes (dual un-merged axes + per-field source dates)** |
| **PIN Code Lookup + Quick Pills** | Yes | No | **Yes** |
| **India/State Drill-Down + Escalation Chain** | Basic dropdowns | Yes (`/who` + SVG map) | **Yes** |
| **Compare (up to 3)** | Yes (clips on laptop) | No (404) | **Yes (responsive + `?slugs=` + floating tray)** |
| **Cloudflare Turnstile + Anti-Brigading** | No widget | Yes | **Yes (Turnstile Free + salted hash + min-vote threshold)** |
| **Shareable PNG/SVG Report Card** | Link/button | Social links only | **Yes (one-click WhatsApp/X image card)** |
| **DPDP Privacy + Right-of-Reply + Moderation** | Yes | Yes | **Yes** |
| **Hosting + DB Cost** | Vercel | Vercel + AdSense | **₹0 (GitHub Pages / Vercel Free + Supabase Free)** |

---

## Reference Platforms

- **`rankyourpolitician.com`** (`ForPublicOrg/rankyourpolitician`) — non-partisan open-source Next.js app on Vercel; separates verified official records from login-less public sentiment, uses geo drill-down (`National → State → District → Constituency`), and salted hashes to limit duplicate votes.
- **`janrate-8z9bvr5ta-arav-46b1.vercel.app`** — crowdsourced platform for rating MPs, MLAs, and local district offices with Indian language support.
