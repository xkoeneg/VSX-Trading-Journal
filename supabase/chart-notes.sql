-- VSX Trading Journal - a note for each chart timeframe of a trade.
-- Run ONCE in Supabase: SQL Editor -> New query -> paste -> Run. Safe to run again.
alter table public.trades
  add column if not exists chart_notes jsonb not null default '{}'::jsonb;
