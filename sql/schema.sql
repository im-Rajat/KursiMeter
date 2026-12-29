-- ============================================================================
-- KursiMeter — Supabase / PostgreSQL Schema (Phase 2 Production Migration)
-- Designed for ₹0 Supabase Free Tier (500 MB DB ≈ 500,000+ citizen ratings)
-- Run this in Supabase SQL Editor when switching from Phase 1 local store.
-- ============================================================================

create extension if not exists pgcrypto;

-- 1. Locations (States, Districts, Constituencies, PIN mappings)
create table if not exists public.locations (
  id uuid primary key default gen_random_uuid(),
  state text not null,
  state_code text not null,
  district text not null,
  constituency text,
  pin_codes text[] not null default '{}',
  created_at timestamptz not null default now()
);

create index if not exists idx_locations_state_district
  on public.locations (state, district);
create index if not exists idx_locations_pins
  on public.locations using gin (pin_codes);

-- 2. Profiles (Elected Representatives & Permanent Public Offices)
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  entity_type text not null check (entity_type in ('elected', 'office')),
  role_category text not null check (role_category in (
    'MP', 'MLA', 'MLC', 'CORPORATOR', 'DM', 'GST', 'POLICE', 'MUNICIPAL', 'OTHER'
  )),
  title text not null,                 -- Official full name OR institutional office name
  subtitle text not null,              -- Constituency / jurisdiction description
  party_or_dept text not null,         -- Political party (elected) or department (office)
  state text not null,
  state_code text not null,
  district text not null,
  constituency text,
  pin_codes text[] not null default '{}',
  address text,
  official_email text,
  official_portal_url text,
  role_explainer text not null,        -- "What can this office actually do?"
  cohort_group text,                   -- e.g., 'minister' vs 'backbencher' (fixes apples-to-oranges!)
  is_demo boolean not null default false,
  -- Verified Official Record Axis (strictly separate from citizen ratings)
  official_record jsonb not null default '{}'::jsonb,
  -- Official Right-of-Reply clarification (verified via .gov.in / .nic.in)
  official_reply jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_filters
  on public.profiles (entity_type, role_category, state, district);
create index if not exists idx_profiles_pins
  on public.profiles using gin (pin_codes);

-- 3. Tenures (Supports transfer history for BOTH elected terms & bureaucrats!)
create table if not exists public.tenures (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  holder_name text not null,           -- e.g., "Demo Office Holder (IAS)" or elected term label
  term_label text not null,            -- e.g., "2024–2029", "2023–Present", "Permanent Office"
  start_date date,
  end_date date,                       -- NULL = current holder
  is_current boolean not null default true,
  source_url text,
  created_at timestamptz not null default now()
);

create index if not exists idx_tenures_profile_current
  on public.tenures (profile_id, is_current);

-- 4. Citizen Ratings (strict 0.0 to 5.0 in 0.5 steps; 1 active vote per tenure per voter_hash)
create table if not exists public.ratings (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  tenure_id uuid references public.tenures(id) on delete set null,
  overall_score numeric(2,1) not null check (
    overall_score >= 0 and overall_score <= 5 and mod((overall_score * 10)::int, 5) = 0
  ),
  -- Only keys the user actually interacted with (NO default 3.0 bias!)
  criteria_scores jsonb not null default '{}'::jsonb,
  tags text[] not null default '{}' check (coalesce(array_length(tags, 1), 0) <= 3),
  review_text text check (char_length(review_text) <= 300),
  service_context text,
  voter_hash text not null,            -- Salted rotating SHA-256; NEVER store raw IP
  is_verified_citizen boolean not null default false,
  helpful_count int not null default 0,
  flag_count int not null default 0,
  status text not null default 'published' check (status in ('published', 'flagged', 'hidden')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (profile_id, voter_hash)
);

create index if not exists idx_ratings_profile_status
  on public.ratings (profile_id, status, created_at desc);

-- 5. Rating Helpful Votes (1 per voter_hash per rating)
create table if not exists public.rating_helpful (
  rating_id uuid not null references public.ratings(id) on delete cascade,
  voter_hash text not null,
  created_at timestamptz not null default now(),
  primary key (rating_id, voter_hash)
);

-- 6. Reports (3+ independent flags auto-hide a review pending moderation)
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  rating_id uuid not null references public.ratings(id) on delete cascade,
  reason text not null check (reason in ('abuse', 'defamation', 'spam', 'doxxing', 'wrong_office')),
  notes text check (char_length(notes) <= 300),
  reporter_hash text not null,
  status text not null default 'open' check (status in ('open', 'reviewed', 'dismissed')),
  created_at timestamptz not null default now(),
  unique (rating_id, reporter_hash)
);

-- 7. Submissions ("Suggest an Official / Office" or "Report a Transfer")
create table if not exists public.submission_requests (
  id uuid primary key default gen_random_uuid(),
  request_type text not null default 'new_profile' check (request_type in ('new_profile', 'transfer_update', 'correction')),
  title text not null,
  role_category text not null,
  state text not null,
  district text not null,
  jurisdiction text not null,
  pin_codes text[] not null default '{}',
  party_or_dept text,
  source_url text,
  notes text check (char_length(notes) <= 500),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

-- ============================================================================
-- Row Level Security (RLS)
-- Public can READ published data; all WRITES go through server API route handlers
-- using the Supabase service_role key (after Turnstile + rate limit + PII filter).
-- ============================================================================

alter table public.locations enable row level security;
alter table public.profiles enable row level security;
alter table public.tenures enable row level security;
alter table public.ratings enable row level security;
alter table public.rating_helpful enable row level security;
alter table public.reports enable row level security;
alter table public.submission_requests enable row level security;

create policy "Public read locations" on public.locations for select using (true);
create policy "Public read profiles" on public.profiles for select using (true);
create policy "Public read tenures" on public.tenures for select using (true);
create policy "Public read published ratings" on public.ratings
  for select using (status = 'published');

-- Note: ratings, reports, helpful votes, and submissions are written via
-- Next.js server routes with service_role key to enforce Turnstile, salted
-- voter_hash, rate limiting, profanity/PII filtering, and auto-hide rules.
