-- VSX Trading Journal - lets you drag chart pictures into the order you want.
-- Run ONCE in Supabase: SQL Editor -> New query -> paste -> Run. Safe to run again.
alter table public.trade_screenshots
  add column if not exists position integer not null default 0;

-- Give the pictures you already have an order (oldest first) within each trade and timeframe,
-- only for trades that haven't been ordered yet.
with ranked as (
  select id, row_number() over (partition by trade_id, timeframe order by created_at, id) - 1 as pos
  from public.trade_screenshots
)
update public.trade_screenshots s
set position = r.pos
from ranked r
where s.id = r.id
  and not exists (
    select 1 from public.trade_screenshots x where x.trade_id = s.trade_id and x.position > 0
  );
