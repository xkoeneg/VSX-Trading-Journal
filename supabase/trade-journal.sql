-- VSX Trading Journal - trade journal fields (Trade #, risk, rules, confluences, mistakes, reflection...).
-- Run ONCE in Supabase: SQL Editor -> New query -> paste -> Run. Safe to run again.
-- Run it BEFORE using the new app version, otherwise loading/saving trades will fail.

-- 1) New columns on trades -----------------------------------------------------------------------
alter table public.trades
  add column if not exists trade_number integer,
  add column if not exists confluences text[] not null default '{}',
  add column if not exists mistakes text[] not null default '{}',
  add column if not exists stop_loss numeric,
  add column if not exists take_profit numeric,
  add column if not exists risk numeric check (risk is null or risk > 0),
  add column if not exists closed_at timestamptz,
  add column if not exists rules text check (rules is null or rules in ('followed', 'broken')),
  add column if not exists mistakes_analysis text,
  add column if not exists lessons text;

-- 2) Move the old data over (only runs while the old columns still exist) ------------------------
do $$
begin
  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'trades' and column_name = 'followed') then
    update public.trades set rules = case when followed then 'followed' else 'broken' end where rules is null;
  end if;
  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'trades' and column_name = 'r') then
    -- risk = |P&L / R|, so the R multiple (P&L / risk) comes out the same as before.
    update public.trades set risk = abs(pnl / r) where risk is null and r is not null and r <> 0 and pnl <> 0;
  end if;
end $$;

-- Trade # : oldest = 1, per user (same as the old numbering in Trade History).
update public.trades t
set trade_number = n.rn
from (
  select id, row_number() over (partition by user_id order by opened_at asc, created_at asc, id) as rn
  from public.trades
) n
where t.id = n.id and t.trade_number is null;

alter table public.trades alter column trade_number set not null;
alter table public.trades alter column trade_number set default 1;

-- 3) Entry price and size are optional now; the old R and followed columns are replaced ----------
alter table public.trades alter column entry_price drop not null;
alter table public.trades alter column size drop not null;
alter table public.trades drop constraint if exists trades_size_check;
alter table public.trades add constraint trades_size_check check (size is null or size > 0);
alter table public.trades drop column if exists r;
alter table public.trades drop column if exists followed;

-- 4) The user's own lists for the creatable selects (setups, confluences, mistakes) ---------------
create table if not exists public.journal_options (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('setup', 'confluence', 'mistake')),
  name text not null check (length(trim(name)) > 0),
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
  created_at timestamptz not null default now()
);
create index if not exists trade_screenshots_trade_idx on public.trade_screenshots (trade_id);
alter table public.trade_screenshots enable row level security;
drop policy if exists "trade_screenshots: own rows" on public.trade_screenshots;
create policy "trade_screenshots: own rows" on public.trade_screenshots
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
