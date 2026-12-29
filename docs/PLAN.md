# KursiMeter — Project Plan & Build Status

> **Tagline:** *"Every chair has a report card."*  
> **Live URL:** [https://kursimeter.vercel.app](https://kursimeter.vercel.app)  
> **Redirect:** `https://im-rajat.github.io/KursiMeter/` (self-contained inside `./redirect` + GitHub Actions)  
> **Cost:** **₹0/month** (Vercel Hobby Free + Supabase Free Mumbai + Cloudflare Turnstile Free + GitHub Free)  
> **Related Docs:** [README.md](../README.md) · [INFRASTRUCTURE.md](./INFRASTRUCTURE.md)

---

## Current Status Summary

| Phase | Scope | Status |
| :--- | :--- | :--- |
| **Phase 1 — MVP & Original UI** | Next.js 15 + TypeScript + Tailwind v4, warm editorial paper palette, semicircular `MeterGauge`, split hero, Civic Pulse band, 1-click role tiles, 2-col report cards, dual-axis profile, `0.0–5.0` rating sidebar (unset-until-touched sub-criteria), PNG Share Card + dynamic `opengraph-image.tsx`, `/compare`, `/who`, `/guidelines`, `/privacy`, `/grievance`, `/moderation`, Suggest/Transfer modal | **Done & Live** |
| **Phase 2 — Backend & Integrity** | Supabase PostgreSQL (`sql/schema.sql` + RLS + `supabase-admin.ts` + async `repository.ts` w/ 5-min cache), Cloudflare Turnstile widget + server verification, salted SHA-256 `voter_hash`, rate limiting, English/Hinglish PII & profanity filter, 3-flag auto-hide | **Done (confirm Vercel env vars + Turnstile hostname)** |
| **Phase 2.5 — Real All-India Data** | `scripts/import-india.mjs` imported **8,463 real, source-cited profiles** into Supabase Mumbai (`540` LS MPs, `242` RS MPs, `4,099` MLAs, `414` MLCs, `3,168` District Offices across `792` districts; demo rows cleared) | **Done & Seeded in Supabase** |
| **Phase 3 — Growth & SEO** | Free India Post PIN lookup (`19,000+` PINs), live Google News India RSS (*In the News* spotlight + per-neta headlines), lazy `/api/profiles/[slug]/extra` (portraits, Minister portfolios, career/terms, all emails, district helpline, CAG PDFs, case-by-case court cases), civic handbook pages (`/hierarchy`, `/rights`, `/elections`, `/guides`, `/for-leaders`, `/about`), `/state/[code]` SEO pages, `sitemap.ts`, `robots.ts`, `vercel.json` (`bom1` Mumbai), compact card payload | **Done & Live** |
| **Phase 4 — Scale & Trust** | Upstash Redis distributed rate limiting, optional Google/OTP *"Verified Citizen"* filter, officer tenure/transfer population, Hindi + regional languages (`next-intl`), interactive India SVG map | **Planned** |

---

## Competitive Audit (JanRate & RankYourPolitician → KursiMeter)

| Feature | JanRate | RankYourPolitician | **KursiMeter (Built)** |
| :--- | :---: | :---: | :---: |
| **MPs & MLAs** | `4,664` | `5,295` | **`5,295`** (`540` LS + `242` RS + `4,099` MLA + `414` MLC) |
| **District Public Offices** *(DM, GST, Police, Municipal)* | `3,156` (permanent only) | `66` (info-only, 0 GST) | **`3,168`** across `792` districts (permanent + tenure-ready) |
| **0–5 Rating Scale** | `0.5` steps + chips | Whole `0–5` | **`0.5` steps + 11 tappable chips (`0.0` valid)** |
| **Sub-Criteria Bias** | Defaulted to `3.0` (skewed!) | None | **Unset until user touches** (zero bias!) |
| **Verified Official Record Axis** | Minimal | Yes (teal vs amber) | **Yes (dual un-merged axes + per-field sources)** |
| **Minister vs. Backbencher Fix** | N/A | 1-metric ministers top list | **Separate cohorts** (`minister` vs `legislator`) |
| **Ranking Threshold** | Bayesian only | `5.0 · 1 vote` on lists | **Bayesian + 5+ vote threshold** |
| **PIN Code Lookup** | Yes | No | **Yes** (popular cities now; full India Post CSV in Phase 3) |
| **Compare (up to 3)** | Clips on ~1480px laptop | `404` | **Responsive + live 8,463-profile search + `?slugs=`** |
| **Civic Triage Wizard (`/who`)** | No | Yes | **Yes** (8 issues + escalation ladders) |
| **Anti-Bot (Turnstile)** | No widget visible | Yes | **Yes** (widget + server verify + salted hash) |
| **Shareable Report Card** | Link button | Social links only | **PNG Download + dynamic `opengraph-image.tsx`** |
| **Visual Brand Identity** | Dark navy + yellow grid | Pitch black + indigo | **Warm ivory paper + ink + vermilion + `MeterGauge` dials** |

---

## Live Architecture (As Built)

```mermaid
flowchart TD
    U["Citizen Browser / Mobile"] --> CF["Cloudflare Turnstile (Free)"]
    CF --> V["Next.js 15 App Router (Vercel Hobby)"]
    V --> P["SSR Pages: /, /profile/[slug], /compare, /who, /guidelines, /privacy, /grievance, /moderation"]
    V --> A["API Routes: /api/profiles, /api/ratings, /api/ratings/:id/helpful, /api/reports, /api/submissions, /api/search-index, /api/admin/moderation"]
    A --> M["Zod Validation + Rate Limit + PII/Profanity Filter"]
    M --> S["Supabase PostgreSQL (Mumbai · RLS + 5-min Read Cache)"]
    V --> O["Dynamic Open Graph PNG (next/og)"]
```

---

## Phase 3 Next Priorities (When Ready)

1. **Rotate Secrets & Lock Down Production:** Rotate `SUPABASE_SERVICE_ROLE_KEY` and `TURNSTILE_SECRET_KEY` (previously pasted in chat) and set a strong `ADMIN_PASSWORD` in Vercel.
2. **Full All-India PIN Code Mapping:** Import the free India Post / `data.gov.in` PIN-to-district CSV so *every* 6-digit PIN in India matches its local MP, MLA, DM, GST, Police, and Municipal office (currently major metro/pilot cities are mapped in `KNOWN_DISTRICT_PINS`).
3. **Distributed Rate Limiting:** Swap in-memory `rateBuckets` inside `src/lib/moderation.ts` to **Upstash Redis Free** so rate limits persist cleanly across Vercel serverless instances.
4. **Officer Tenure Updates & Verified Sources:** Populate real current DM/SP/Commissioner tenures gradually via the `/moderation` *"Transfer Update"* queue.
5. **Multilingual Rollout (`next-intl`):** English + Hindi first, then top regional languages.
6. **Optional Verified Citizen Tier:** Add optional Google / Email OTP via Supabase Auth to filter *"All Votes"* vs. *"Verified Local Votes"* on high-profile seats.
7. **Interactive India SVG Map + State Drill-Down Pages:** Add `/state/[code]` SSR pages for even stronger regional Google SEO.
