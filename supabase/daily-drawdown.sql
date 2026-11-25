-- VSX Trading Journal - daily drawdown (optional per-account daily loss limit).
-- Run this ONCE in Supabase: SQL Editor -> New query -> paste -> Run. Safe to run again.
-- Run it BEFORE using the new app version, otherwise saving an account will fail.

alter table public.accounts
  add column if not exists daily_loss_limit numeric check (daily_loss_limit is null or daily_loss_limit > 0);

alter table public.accounts
  add column if not exists daily_reset_hour smallint not null default 5 check (daily_reset_hour between 0 and 23);
