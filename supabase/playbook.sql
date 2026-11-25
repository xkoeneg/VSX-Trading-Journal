-- VSX Trading Journal — Rules Playbook tables.
-- Run this in the Supabase SQL Editor (New query → paste → Run). Safe to run again.
-- It only creates new tables; nothing existing is changed.

-- 1) Pillars: the groups a rule is filed under ("Risk", "Execution", ...). -----------------------
create table if not exists public.playbook_pillars (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  color text not null default 'none',
  icon text not null default 'Layers',
  position integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists playbook_pillars_user_idx on public.playbook_pillars (user_id, position);
alter table public.playbook_pillars enable row level security;
drop policy if exists "playbook_pillars: own rows" on public.playbook_pillars;
create policy "playbook_pillars: own rows" on public.playbook_pillars
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- 2) Rules and dividers. A divider is a row that only has a label (title). --------------------------
-- Deleting a pillar deletes the rules and dividers filed under it.
create table if not exists public.playbook_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  pillar_id uuid not null references public.playbook_pillars (id) on delete cascade,
  item_type text not null default 'rule' check (item_type in ('rule', 'divider')),
  title text not null default '',
  description text,
  category text,
  severity text not null default 'warning' check (severity in ('critical', 'warning', 'info')),
  icon_kind text not null default 'icon' check (icon_kind in ('icon', 'emoji')),
  icon_value text,
  color text not null default 'none',
  bullet_style text not null default 'bullet' check (bullet_style in ('bullet', 'number', 'icon')),
  text_size text not null default 'normal' check (text_size in ('small', 'normal', 'large')),
  position integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists playbook_items_pillar_idx on public.playbook_items (pillar_id, position);
alter table public.playbook_items enable row level security;
drop policy if exists "playbook_items: own rows" on public.playbook_items;
create policy "playbook_items: own rows" on public.playbook_items
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    -- A rule can only be filed under one of your own pillars.
    and exists (
      select 1 from public.playbook_pillars p
      where p.id = pillar_id and p.user_id = (select auth.uid())
    )
  );

-- 3) The page's layout choice (how many pillars sit side by side). -----------------------------------
create table if not exists public.playbook_settings (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  pillars_per_row smallint not null default 2 check (pillars_per_row between 1 and 3)
);
alter table public.playbook_settings enable row level security;
drop policy if exists "playbook_settings: own row" on public.playbook_settings;
create policy "playbook_settings: own row" on public.playbook_settings
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
