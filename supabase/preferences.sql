-- Run once in the Supabase SQL editor.
-- Your small personal settings (broker time, your symbol list, the economic calendar source) are
-- kept here so they follow you to any browser or device, and so a backup can carry them.
alter table public.user_profile add column if not exists preferences jsonb not null default '{}'::jsonb;
