-- Discipline review: the emotions a trade was taken with, and when its review was saved.
-- Run once in the Supabase SQL Editor. Safe to run again.
--
-- A trade waits in "Pending Review" on the Discipline Tracker until it has a rules status and at
-- least one emotion. (If you ran an earlier version of this file, nothing needs to change.)

alter table public.trades
  add column if not exists emotions text[] not null default '{}';

alter table public.trades
  add column if not exists reviewed_at timestamptz;

-- Emotions are a new kind of entry in the user's own pick-lists.
alter table public.journal_options drop constraint if exists journal_options_kind_check;
alter table public.journal_options
  add constraint journal_options_kind_check
  check (kind in ('setup', 'confluence', 'mistake', 'emotion'));
