-- VSX Trading Journal — Strategy models, Daily Creed and Pre-Session Protocol (Rules Playbook page).
-- Run this in the Supabase SQL Editor AFTER playbook.sql. Safe to run again.

-- 1) Settings row: the user's own creed quotes and pre-session protocol. -----------------------------
alter table public.playbook_settings add column if not exists quotes jsonb not null default '[]'::jsonb;
alter table public.playbook_settings add column if not exists protocol_items jsonb not null default '[]'::jsonb;
alter table public.playbook_settings add column if not exists protocol_day date;
alter table public.playbook_settings add column if not exists protocol_done jsonb not null default '[]'::jsonb;

-- 2) Strategy models. Pictures are files in the private bucket below; the lists hold their paths. ----
create table if not exists public.playbook_strategies (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (length(trim(title)) > 0),
  summary text,
  images jsonb not null default '[]'::jsonb,
  steps jsonb not null default '[]'::jsonb,
  position integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists playbook_strategies_user_idx on public.playbook_strategies (user_id, position);
alter table public.playbook_strategies enable row level security;
drop policy if exists "playbook_strategies: own rows" on public.playbook_strategies;
create policy "playbook_strategies: own rows" on public.playbook_strategies
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- 3) Private bucket for the strategy pictures; each user can only touch their own folder. -------------
insert into storage.buckets (id, name, public)
values ('playbook-images', 'playbook-images', false)
on conflict (id) do nothing;

drop policy if exists "playbook-images: own folder" on storage.objects;
create policy "playbook-images: own folder" on storage.objects
  for all to authenticated
  using (
    bucket_id = 'playbook-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'playbook-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
