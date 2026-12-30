# KursiMeter - End-to-End Guide (Architecture, Infra & Plan)

> **Tagline:** *"Every chair has a report card."*  
> **Live App:** [https://kursimeter.vercel.app](https://kursimeter.vercel.app)  
> **Portfolio Redirect:** `https://im-rajat.github.io/KursiMeter/` *(self-contained in `./redirect` + GitHub Actions)*  
> **Monthly Cost:** **₹0/month** *(Vercel Hobby + Supabase Free Mumbai + Cloudflare Turnstile Free + GitHub Free)*  
> **Overview Doc:** [README.md](../README.md)

This guide puts everything about KursiMeter in one place. If someone asks how the site works, why each tool is used, or what had to be set up by hand, you can read this file top to bottom and explain the whole project in simple words.

---

## 1. What exactly KursiMeter is and Why I build it?

> *"I built **KursiMeter** so anyone in India can check and rate the public office they actually deal with - whether that's an MP, MLA, DM, GST office, Police station, or Municipal Corporation. It runs for **₹0/month** on Next.js, TypeScript, Tailwind CSS, Supabase PostgreSQL, Cloudflare Turnstile, and Vercel. Unlike other rating sites, it keeps **verified official facts** (Digital Sansad attendance, questions, debates, and Election Commission affidavits) completely separate from **citizen opinion scores (0.0-5.0)**, tracks **officer tenures** so transfers never wipe history, blocks bots & spam with **Turnstile + salted hashes + velocity alerts**, and generates shareable report cards for WhatsApp and X."*

---

## 2. How the Tools Work Together (Simple Analogy)

If you think of KursiMeter like running a restaurant, each free service handles one clear job:

| Tool | Think of it like | What it does for KursiMeter | Cost |
| :--- | :--- | :--- | :---: |
| **GitHub** | The recipe book | Stores all code, history, and hosts the tiny redirect at `im-rajat.github.io/KursiMeter/`. | ₹0 |
| **Vercel** | The building & kitchen | Builds the Next.js site, serves pages fast from Mumbai (`bom1`), and runs server API routes safely so secret keys stay hidden. | ₹0 |
| **Supabase** | The locked storeroom | Holds our PostgreSQL database in Mumbai (`ap-south-1`): all **8,463 profiles**, tenures, votes, replies, reports, and submissions. | ₹0 |
| **Cloudflare Turnstile** | The friendly bouncer | Checks that a voter is a real person (not a bot script) before accepting a rating, without annoying image puzzles. | ₹0 |
| **Google Search Console** | The phone book listing | Helps Google discover, verify, and index our pages through `sitemap.xml` and `robots.txt`. | ₹0 |
| **Upstash Redis** *(Optional)* | A shared notepad | Syncs rate limits across Vercel server instances if traffic spikes. If left unset, the app falls back to in-memory limiting automatically. | ₹0 |

---

## 3. How the App Is Built

```mermaid
flowchart TD
    U["Citizen (Mobile or Desktop, EN / हिन्दी)"] --> CF["Cloudflare Turnstile (Bot check)"]
    CF --> V["Next.js 15 App (Vercel · Mumbai bom1)"]
    V --> P["Pages: Home, Profile, Area, State, Compare, Roles, Rights, Guides, Admin"]
    V --> A["Server API Routes (ratings, replies, profiles, activity, reports, submissions, admin)"]
    A --> M["Validation + Rate Limit + PII & Profanity Filter"]
    M --> S["Supabase PostgreSQL (Mumbai ap-south-1 · RLS on)"]
    V --> SEO["Sitemap, Robots, Open Graph PNGs & PWA Manifest"]
```

### Our Database Tables (`sql/schema.sql` + Migration 002)
Row Level Security (RLS) is turned on for every table, which means a visitor's browser can read public information, **but only our server API routes can save new writes** after running safety checks:
* **`profiles`:** All 8,463 MPs, MLAs, MLCs, and permanent district offices, along with their verified `official_record` facts and optional official clarification.
* **`tenures`:** Links each profile to a term or officer tenure (like `2024-2029` or `Permanent Office`) so transfers never erase older history.
* **`ratings`:** Citizen scores from `0.0` to `5.0` (in `0.5` steps), optional sub-criteria (left blank unless touched), up to 3 quick tags, an optional 500-character comment, and a salted `voter_hash`. A unique rule on `(profile_id, voter_hash)` ensures one active vote per device per chair (you can update your vote anytime).
* **`rating_replies`:** One-level replies under citizen reviews. Only people signed in with a verified email magic link can reply, and their email is masked publicly (for example, `ra*** (Verified)`).
* **`rating_helpful`:** Tracks helpful upvotes (one per voter per review).
* **`reports`:** Lets visitors flag abusive, spam, or fake reviews. Three independent flags automatically hide a review until an admin checks it.
* **`submission_requests`:** Stores crowd suggestions for missing offices, corrections, or officer transfers so an admin can review them on `/admin`.
* **`locations`:** Reference location metadata.

---

## 4. Everything We Set Up Manually (Step-by-Step)

Writing code alone does not put a website live. Here is **every manual step done inside external dashboards and locally** so you never forget how it was wired up:

### A. GitHub (`im-Rajat/KursiMeter`)
1. Created the local folder `d:\RK\KursiMeter`, ran `git init`, and pushed the project to `https://github.com/im-Rajat/KursiMeter` (`main` branch).
2. Kept the portfolio redirect inside this same repo (`redirect/index.html` + `.github/workflows/pages-redirect.yml`) instead of modifying `im-Rajat.github.io`.
3. **One-time setting to check:** Open repo **Settings -> Pages -> Source** and pick **`GitHub Actions`**, then re-run the `Deploy GitHub Pages Redirect` workflow so `https://im-rajat.github.io/KursiMeter/` redirects cleanly.

### B. Vercel (Hosting & Environment Variables)
1. Imported the GitHub repo `im-Rajat/KursiMeter` (`main` branch) and named the project **`kursimeter`**, giving the free URL **`https://kursimeter.vercel.app`**.
2. Left Framework as **Next.js** and Root Directory as `./`. Serverless functions are pinned to **Mumbai (`bom1`)** via `vercel.json` so they sit right next to the Supabase Mumbai database.
3. Added these environment variables under **Settings -> Environment Variables** (also mirrored locally in `.env`, which is gitignored):
   * `NEXT_PUBLIC_SITE_URL` = `https://kursimeter.vercel.app`
   * `NEXT_PUBLIC_SUPABASE_URL`
   * `NEXT_PUBLIC_SUPABASE_ANON_KEY` (Supabase publishable key, starts with `sb_publishable_`)
   * `SUPABASE_SERVICE_ROLE_KEY` (Supabase secret key, starts with `sb_secret_`, server-only)
   * `NEXT_PUBLIC_TURNSTILE_SITE_KEY`
   * `TURNSTILE_SECRET_KEY` (server-only)
   * `VOTER_HASH_SALT` (random 64-character hex string for hashing voter IDs)
   * `ADMIN_PASSWORD` (private password for `/admin`)
   * *(Optional)* `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` for persistent rate limiting
4. **Important tip:** Whenever you edit any `NEXT_PUBLIC_*` variable in Vercel, click **Redeploy** so the browser bundle picks up the new value.
5. **Quick live check:** Visit `https://kursimeter.vercel.app/api/profiles` and confirm you see `"dataSource":"supabase"` and `"totalProfiles":8463`.

### C. Supabase (Database, Seed Import & Data Cleanup)
1. Created a free project named **`KursiMeter`** in **Mumbai (`ap-south-1`)**.
2. Opened **SQL Editor**, pasted [`sql/schema.sql`](../sql/schema.sql), and ran it to create all tables, rules, and RLS policies.
3. Copied the Project URL plus the new API keys (`sb_publishable_...` and `sb_secret_...`) from **Settings -> Data API / API Keys**.
4. Ran the bulk importer script locally once to load **8,463 real, source-cited profiles and 8,463 tenures** (and clear the initial 16 demo profiles):
   ```powershell
   node scripts/import-india.mjs --data-dir "<civic-seed-folder>" --clear-demo
   ```
5. Cleaned messy upstream data directly in Supabase (and saved the same rules in `scripts/import-india.mjs` so future imports stay clean):
   * Merged duplicate state names down to **37 clean values** (36 States/UTs + `Nominated`).
   * Fixed **12** double-space typos in district names.
   * Mapped all **70 Delhi MLAs** into Delhi's 11 real revenue districts (for example, East Delhi now shows its real 6 MLAs plus MP Harsh Malhotra and 4 East Delhi offices).
   * Cleaned `"Delhi (NCT)"` labels on **44** Delhi office records.
   * Mapped **5 Puducherry MLAs** that had constituency names instead of district names and renamed **4** `Pondicherry` offices to `Puducherry`.
6. **Manual steps for the new comments & verified replies update:**
   * Run [`sql/migrations/002_verified_replies.sql`](../sql/migrations/002_verified_replies.sql) in **Supabase SQL Editor** (raises the comment limit from 300 to 500 characters and creates `public.rating_replies`).
   * Go to **Authentication -> URL Configuration -> Redirect URLs** and add `https://kursimeter.vercel.app/**` (and `http://localhost:3000/**` for local tests) so email magic links bring users right back to the profile page.
7. **Nice-to-have performance step:** Add a JSON index (`idx_profiles_record_pct`) on `(official_record->>'percentile')` in SQL Editor so Official Record sorting stays fast as traffic grows.

### D. Cloudflare Turnstile (Bot Protection)
1. Opened Cloudflare Dashboard -> **Application security -> Turnstile** and created a widget named **`KursiMeter`** in **Managed** mode.
2. Under **Hostname Management**, added `localhost` and `kursimeter.vercel.app` (without `https://`).
3. Pasted the **Site Key** and **Secret Key** into `.env` and Vercel Environment Variables.

### E. Google Search Console & Sitemaps (Getting Found on Google)
1. **Why we need a sitemap:** KursiMeter has **over 8,400 profile pages** plus state and guide pages. Without a sitemap, Google can take weeks or months to notice them. A sitemap is basically a clean table of contents that lists every page we want Google to index.
2. **How our sitemap works (automatic):**
   * [`src/app/sitemap.ts`](../src/app/sitemap.ts) builds **`https://kursimeter.vercel.app/sitemap.xml`** automatically from Supabase and refreshes once a day (`revalidate = 86400`).
   * It includes:
     * **12 static pages** (Home, Compare, Roles, Rights, Guides, Structure, Elections, For Leaders, Guidelines, About, Privacy, Grievance)
     * **All ~8,463 `/profile/[slug]` pages** with `lastModified` timestamps
     * **Every `/state/[code]` landing page** (excluding `NOM`)
   * [`src/app/robots.ts`](../src/app/robots.ts) serves **`https://kursimeter.vercel.app/robots.txt`**, allows normal pages, blocks private routes (`/admin`, `/moderation`, `/api/admin/`), and tells search engines where `sitemap.xml` lives.
3. **What we did manually in Google Search Console:**
   * Opened Google Search Console and added a **URL prefix** property for **`https://kursimeter.vercel.app/`**.
   * Chose the **HTML tag** verification method (not HTML file) and pasted the verification code (`fpR9ivpwXccJYdFnoplZmKf5ebnM1RxMgGqokGHDC8Y`) into `metadata.verification.google` inside [`src/app/layout.tsx`](../src/app/layout.tsx).
   * Pushed and deployed to Vercel, then clicked **Verify** in Search Console to confirm ownership.
   * Opened **Indexing -> Sitemaps**, typed **`sitemap.xml`**, and clicked **Submit**.
   * **Good to know:** Brand-new Vercel sites often show *"Couldn't fetch"* for the first day or two in Search Console even when `https://kursimeter.vercel.app/sitemap.xml` loads fine (`200 OK`, ~1.66 MB XML). Just use **URL Inspection -> Request Indexing** on the homepage and re-check the Sitemaps tab later.

---

## 5. Key Features & References

### What KursiMeter Includes
* **All-India coverage:** `5,295` elected reps (`540` LS MPs, `242` RS MPs, `4,099` MLAs, `414` MLCs) and `3,168` permanent district offices (DM, GST, Police, Municipal) across `37` States/UTs.
* **Separate fact vs. opinion:** Official records (Digital Sansad, ECI/MyNeta affidavits, and public benchmarks) stay completely separate from citizen `0.0-5.0` ratings.
* **Fair scoring rules:** Ministers and legislators are ranked in separate cohorts, optional sub-criteria stay blank until touched, and ranking uses Bayesian smoothing with a 5-vote minimum threshold.
* **Fast discovery:** Free `19,000+` PIN code lookup (India Post API), instant search autocomplete dropdown, clickable 36-tile India map, exact-match district filtering, elected-first sorting, and one compact filter bar.
* **Mobile-first design:** 2-column compact profile cards on phones (3-column on desktop), collapsible mobile filter drawer, sticky bottom nav (`Explore · Compare · Roles · Add`), sticky `Rate (0-5)` bar on profile pages, swipeable quick-rate pills, horizontal state scroller, native phone Share sheet (`navigator.share`), and `16px` mobile inputs to avoid iOS auto-zoom.
* **Shareable scorecards:** Dedicated `/state/[code]` and `/area/[state]/[district]` pages, side-by-side `/compare` (up to 3 chairs with `1200x630` PNG export), single-profile PNG share cards, and automatic Open Graph previews.
* **Unified hero & helpful extras:** One compact `HeroSpotlightCard` (*In the News* carousel with live ratings, clickable name/avatar, always-visible quick tags, and inline `0-5` rating), live real-only activity strip, English/Hindi toggle (`EN / हिन्दी`), `/who` civic problem wizard, and installable PWA manifest.
* **Comments, replies & safety:** `500`-character comments with neutral prompts, optional Verified Citizen email magic-link login for 1-level replies, Turnstile, salted SHA-256 voter hashes (no raw IPs), Upstash-ready distributed rate limiting, PII/profanity filtering, 3-flag auto-hide, `/admin` console with brigading velocity alerts, DPDP Act 2023 `/privacy`, and IT Rules 2021 `/grievance`.

### References & Inspiration
* **JanRate:** Inspiration for making MP, MLA, and district office ratings simple for everyday citizens.
* **RankYourPolitician:** [`ForPublicOrg/rankyourpolitician`](https://github.com/ForPublicOrg/rankyourpolitician) (MIT-licensed open-source seed dataset and inspiration for separating official records from citizen opinions).

---

## 6. Current Status

| Stage | What it covers | Status |
| :--- | :--- | :--- |
| **Phase 1 - Core App** | Next.js 15 UI, warm paper theme, `MeterGauge` dials, rating flow, share cards, `/compare`, `/who`, legal pages, `/admin` | Done & live |
| **Phase 2 - Backend & Safety** | Supabase Postgres + RLS, Turnstile, salted hashes, rate limiting, PII filter, 3-flag auto-hide, velocity alerts | Done & live |
| **Phase 2.5 - Real Data** | 8,463 real profiles imported, states cleaned, Delhi & Puducherry MLAs mapped, exact district filtering, elected-first sorting | Done & live |
| **Phase 3 - Growth, SEO & Mobile** | PIN lookup, live news spotlight (live ratings, no duplicates), sitemap & GSC verified, `/state` & `/area` pages, India tile map, Hindi toggle, PWA, live search autocomplete, mobile-first 2/3-col grid & bottom nav | Done & live |
| **Phase 4 - Scale & Trust** | 500-char comments & Verified Citizen 1-level replies (code done, run SQL migration), optional Upstash Redis keys, remaining state MLA district cleanup (`UP`, `MP`, `Gujarat`), officer transfer updates, more languages | In progress |

---

## 7. Quick Checklist & Troubleshooting

### Still To Do in Dashboards
1. Run `sql/migrations/002_verified_replies.sql` in **Supabase SQL Editor** and add `https://kursimeter.vercel.app/**` under **Authentication -> URL Configuration -> Redirect URLs**.
2. Rotate `SUPABASE_SERVICE_ROLE_KEY` and `TURNSTILE_SECRET_KEY` (if ever pasted outside `.env`/Vercel), update them in Vercel and `.env`, and redeploy.
3. Confirm GitHub Pages source is set to **`GitHub Actions`** on `im-Rajat/KursiMeter` and re-run `pages-redirect.yml`.
4. *(Optional)* Add `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` in Vercel for persistent cross-instance rate limiting, and create the `idx_profiles_record_pct` SQL index in Supabase.
5. Re-check `sitemap.xml` inside Google Search Console after Google finishes its first crawl.

### Common Problems & Quick Fixes

| What you see | Likely cause & fix |
| :--- | :--- |
| `/api/profiles` says `"dataSource": "local"` | Supabase env vars are missing in Vercel (or forgot to **Redeploy**), or the `profiles` table is empty. |
| Rating returns `403 Human verification failed` | `kursimeter.vercel.app` is missing from Cloudflare Turnstile **Hostname Management**, or the Secret Key does not match the Site Key. |
| `/admin` says invalid password | Double-check `ADMIN_PASSWORD` in Vercel Environment Variables. |
| Reply submit says table is not ready | Run `sql/migrations/002_verified_replies.sql` in Supabase SQL Editor. |
| Site stops loading data after 7 quiet days | Supabase Free tier auto-pauses idle projects. Click **Restore** in the Supabase dashboard. |
| Search Console says *"Couldn't fetch"* for `sitemap.xml` | Normal on brand-new sites if `https://kursimeter.vercel.app/sitemap.xml` itself opens fine in your browser. Request indexing on the homepage and check again later. |
| `im-rajat.github.io/KursiMeter/` shows 404 | Turn on **Settings -> Pages -> Source: GitHub Actions** in `im-Rajat/KursiMeter` and re-run the redirect workflow. |

---

*Note: Remember to update both `README.md` and `docs/GUIDE.md` whenever we add, change, or remove features, routes, env vars, or manual dashboard steps.*
