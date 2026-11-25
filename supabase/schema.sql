-- VSX Trading Journal — database schema (Phase 7).
-- Run this ONCE in the NEW Supabase project: SQL Editor → New query → paste → Run.
-- It only creates new tables (accounts, trades). Safe to run again: nothing is dropped except its own policies.

create table if not exists public.accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  account_number text,
  firm text not null,
  plan text,
  type text not null check (type in ('Demo', 'Eval', 'Funded', 'Live')),
  market text not null check (market in ('CFD', 'Futures', 'Forex', 'Stocks', 'Crypto')),
  starting_balance numeric not null check (starting_balance > 0),
  liquidation_level numeric,
  -- Balance the account should reach (optional profit goal).
  profit_target numeric check (profit_target is null or profit_target > 0),
  -- Optional daily loss limit (USD, closed trades) and the hour (0-23, Philippine time) a trading day starts.
  daily_loss_limit numeric check (daily_loss_limit is null or daily_loss_limit > 0),
  daily_reset_hour smallint not null default 5 check (daily_reset_hour between 0 and 23),
  -- Manual "violated" flag (cleared by a reset payout).
  violated boolean not null default false,
  -- Liquidation level trails the best end-of-day balance and locks at the starting balance.
  trailing_drawdown boolean not null default false,
  created_at timestamptz not null default now()
);

-- For a database created before the profit target existed (safe to run again).
alter table public.accounts
  add column if not exists profit_target numeric check (profit_target is null or profit_target > 0);

-- For a database created before the daily drawdown existed (safe to run again).
alter table public.accounts
  add column if not exists daily_loss_limit numeric check (daily_loss_limit is null or daily_loss_limit > 0);
alter table public.accounts
  add column if not exists daily_reset_hour smallint not null default 5 check (daily_reset_hour between 0 and 23);

-- Manual "violated" flag (a rule break the app can't see). Cleared by a reset payout.
alter table public.accounts
  add column if not exists violated boolean not null default false;

create table if not exists public.trades (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- Removing an account removes its trades too (the app already does this).
  account_id uuid not null references public.accounts (id) on delete cascade,
  symbol text not null,
  side text not null check (side in ('Long', 'Short')),
  session text,
  setups text[] not null default '{}',
  tags text[] not null default '{}',
  entry_price numeric,
  exit_price numeric,
  size numeric check (size is null or size > 0),
  pnl numeric not null,
  risk numeric check (risk is null or risk > 0),
  stop_loss numeric,
  take_profit numeric,
  closed_at timestamptz,
  trade_number integer not null default 1,
  confluences text[] not null default '{}',
  mistakes text[] not null default '{}',
  mistakes_analysis text,
  lessons text,
  emotions text[] not null default '{}',
  reviewed_at timestamptz,
  chart_notes jsonb not null default '{}'::jsonb,
  opened_at timestamptz not null,
  notes text,
  rules text check (rules is null or rules in ('followed', 'broken')),
  created_at timestamptz not null default now()
);

create index if not exists accounts_user_idx on public.accounts (user_id);
create index if not exists trades_user_opened_idx on public.trades (user_id, opened_at desc);
create index if not exists trades_account_idx on public.trades (account_id);

-- Row Level Security: every user only ever sees and changes their own rows.
alter table public.accounts enable row level security;
alter table public.trades enable row level security;

drop policy if exists "accounts: own rows" on public.accounts;
create policy "accounts: own rows" on public.accounts
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "trades: own rows" on public.trades;
create policy "trades: own rows" on public.trades
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    -- A trade can only point at one of your own accounts.
    and exists (
      select 1 from public.accounts a
      where a.id = account_id and a.user_id = (select auth.uid())
    )
  );

-- Payouts: money taken out of an account. "reset" starts a new cycle (balance back to the starting balance),
-- "deduct" only subtracts it. Safe to run again.
create table if not exists public.payouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- Removing an account removes its payouts too.
  account_id uuid not null references public.accounts (id) on delete cascade,
  amount numeric not null check (amount >= 0),
  mode text not null check (mode in ('reset', 'deduct')),
  paid_at timestamptz not null,
  note text,
  created_at timestamptz not null default now()
);

create index if not exists payouts_user_paid_idx on public.payouts (user_id, paid_at desc);
create index if not exists payouts_account_idx on public.payouts (account_id);

alter table public.payouts enable row level security;

drop policy if exists "payouts: own rows" on public.payouts;
create policy "payouts: own rows" on public.payouts
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    -- A payout can only point at one of your own accounts.
    and exists (
      select 1 from public.accounts a
      where a.id = account_id and a.user_id = (select auth.uid())
    )
  );

-- 4) The user's own lists for the creatable selects (setups, confluences, mistakes, emotions) ---------------
create table if not exists public.journal_options (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('setup', 'confluence', 'mistake', 'emotion')),
  name text not null check (length(trim(name)) > 0),
  color text not null default 'none',
  position integer not null default 0,
  created_at timestamptz not null default now(),
  unique (user_id, kind, name)
);
alter table public.journal_options enable row level security;
drop policy if exists "journal_options: own rows" on public.journal_options;
create policy "journal_options: own rows" on public.journal_options
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 5) Chart screenshots per timeframe (used by the upcoming Charts panel) --------------------------
create table if not exists public.trade_screenshots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  trade_id uuid not null references public.trades (id) on delete cascade,
  timeframe text not null check (timeframe in ('result', 'daily', '4h', '1h', '30m', '15m', '5m', '1m')),
  -- Path in the private "trade-screenshots" storage bucket.
  path text not null,
  position integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists trade_screenshots_trade_idx on public.trade_screenshots (trade_id);
alter table public.trade_screenshots enable row level security;
drop policy if exists "trade_screenshots: own rows" on public.trade_screenshots;
create policy "trade_screenshots: own rows" on public.trade_screenshots
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 6) Rules Playbook (also in playbook.sql, for a database that already exists) ---------------------------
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

-- 7) Strategy models, creed, pre-session protocol (also in playbook-strategies.sql) ---------------------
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
  example_notes text,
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

-- 9) Life Discipline Hub (also in life-discipline.sql) ------------------------------------------------
create table if not exists public.life_discipline (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  config jsonb not null default '{}'::jsonb,
  start_date date,
  logs jsonb not null default '{}'::jsonb,
  presets jsonb not null default '[]'::jsonb
);
alter table public.life_discipline enable row level security;
drop policy if exists "life_discipline: own row" on public.life_discipline;
create policy "life_discipline: own row" on public.life_discipline
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- 10) Profile (also in profile.sql) ----------------------------------------------------------------

create table if not exists public.user_profile (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  display_name text check (display_name is null or length(trim(display_name)) between 1 and 24),
  avatar_kind text not null default 'preset' check (avatar_kind in ('preset', 'photo')),
  avatar_preset text not null default 'hoodie',
  -- Path of the photo in the private "profile-photos" bucket.
  avatar_path text,
  hide_email boolean not null default false
);
-- Small personal settings (see `supabase/preferences.sql`).
alter table public.user_profile add column if not exists preferences jsonb not null default '{}'::jsonb;
alter table public.user_profile enable row level security;
drop policy if exists "user_profile: own row" on public.user_profile;
create policy "user_profile: own row" on public.user_profile
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Private bucket for the photos; each user can only touch their own folder.
insert into storage.buckets (id, name, public)
values ('profile-photos', 'profile-photos', false)
on conflict (id) do nothing;

drop policy if exists "profile-photos: own folder" on storage.objects;
create policy "profile-photos: own folder" on storage.objects
  for all to authenticated
  using (
    bucket_id = 'profile-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'profile-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- 11) Read-only sharing: viewer passcodes (also in viewer-share.sql) ---------------------------------
-- The full section lives in `supabase/viewer-share.sql` (tables, functions and the photo policy).
-- For a NEW project run that file right after this one.
