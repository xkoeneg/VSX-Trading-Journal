-- VSX Trading Journal - trailing drawdown (futures style).
-- Run ONCE in Supabase: SQL Editor -> New query -> paste -> Run. Safe to run again.
-- Run it BEFORE using the new app version, otherwise saving an account will fail.

alter table public.accounts
  add column if not exists trailing_drawdown boolean not null default false;
