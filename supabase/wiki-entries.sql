-- Knowledge Wiki: one row per concept. Safe to run again.
-- Run supabase/market-notices.sql FIRST: wiki diagrams are kept in its private `notice-images` bucket.

create table if not exists public.wiki_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (length(trim(title)) > 0),
  category text not null default 'PD Arrays',
  content text not null default '',
  context_notes text not null default '',
  key_rules text[] not null default '{}',
  best_session text not null default '',
  timeframe text not null default '',
  -- List of picture paths in the `notice-images` bucket.
  images jsonb not null default '[]'::jsonb,
  -- Ids of linked concepts.
  related text[] not null default '{}',
  pinned boolean not null default false,
  position integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists wiki_entries_user_idx on public.wiki_entries (user_id, created_at);
alter table public.wiki_entries enable row level security;
drop policy if exists "wiki_entries: own rows" on public.wiki_entries;
create policy "wiki_entries: own rows" on public.wiki_entries
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
