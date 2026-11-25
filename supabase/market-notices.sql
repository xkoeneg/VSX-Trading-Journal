-- Market Notices: price action insights and anti-mistake traps. Safe to run again.
-- Run in the Supabase SQL Editor BEFORE opening the Market Notices page.

create table if not exists public.market_notices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  type text not null default 'insight' check (type in ('insight', 'mistake')),
  title text not null check (length(trim(title)) > 0),
  session text,
  asset text,
  tags text[] not null default '{}',
  headline text not null default '',
  details text not null default '',
  consequence text not null default '',
  fix_headline text not null default '',
  fix_details text not null default '',
  -- Lists of picture paths in the private `notice-images` bucket.
  images jsonb not null default '[]'::jsonb,
  parts jsonb not null default '[]'::jsonb,
  position integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists market_notices_user_idx on public.market_notices (user_id, position);
alter table public.market_notices enable row level security;
drop policy if exists "market_notices: own rows" on public.market_notices;
create policy "market_notices: own rows" on public.market_notices
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Private bucket for the chart pictures; each user can only touch their own folder.
insert into storage.buckets (id, name, public)
values ('notice-images', 'notice-images', false)
on conflict (id) do nothing;

drop policy if exists "notice-images: own folder" on storage.objects;
create policy "notice-images: own folder" on storage.objects
  for all to authenticated
  using (
    bucket_id = 'notice-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'notice-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
