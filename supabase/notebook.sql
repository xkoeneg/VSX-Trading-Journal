-- Notebook: notes and folders. Safe to run again.
-- Run supabase/market-notices.sql FIRST: pictures inside notes live in its private `notice-images` bucket.

create table if not exists public.notebook_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null default '',
  -- A small HTML fragment from the editor; pictures are <img data-path="..."> (no picture data here).
  body text not null default '',
  -- Folder path like 'Trading/Setups'; '' = no folder.
  folder text not null default '',
  tags text[] not null default '{}',
  color text not null default 'none',
  reminder_at timestamptz,
  pinned boolean not null default false,
  favorite boolean not null default false,
  -- Set while the note is in Recently Deleted.
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists notebook_entries_user_idx on public.notebook_entries (user_id, updated_at desc);
alter table public.notebook_entries enable row level security;
drop policy if exists "notebook_entries: own rows" on public.notebook_entries;
create policy "notebook_entries: own rows" on public.notebook_entries
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create table if not exists public.notebook_folders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- Full path, e.g. 'Trading/Setups'.
  name text not null check (length(trim(name)) > 0),
  color text not null default 'none',
  position integer not null default 0,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, name)
);
create index if not exists notebook_folders_user_idx on public.notebook_folders (user_id, position);
alter table public.notebook_folders enable row level security;
drop policy if exists "notebook_folders: own rows" on public.notebook_folders;
create policy "notebook_folders: own rows" on public.notebook_folders
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
