-- ============================================================================
-- KursiMeter Migration 002: 500-char comments + Verified Citizen 1-level replies
-- Run once in Supabase SQL Editor. Safe to re-run (idempotent).
-- ============================================================================

-- 1. Bump review/comment length limit from 300 to 500 characters
alter table public.ratings drop constraint if exists ratings_review_text_check;
alter table public.ratings
  add constraint ratings_review_text_check
  check (char_length(review_text) <= 500);

-- 2. Create 1-level replies table (only Verified Citizens via Supabase Auth may post)
create table if not exists public.rating_replies (
  id uuid primary key default gen_random_uuid(),
  rating_id uuid not null references public.ratings(id) on delete cascade,
  user_id uuid not null,
  author_label text not null default 'Verified Citizen',
  reply_text text not null check (char_length(reply_text) between 2 and 300),
  status text not null default 'published' check (status in ('published', 'hidden')),
  created_at timestamptz not null default now()
);

create index if not exists idx_rating_replies_rating_status
  on public.rating_replies (rating_id, status, created_at asc);

-- RLS: public read of published replies; all writes go through server API route
alter table public.rating_replies enable row level security;

drop policy if exists "Public can read published replies" on public.rating_replies;
create policy "Public can read published replies"
  on public.rating_replies for select
  using (status = 'published');
