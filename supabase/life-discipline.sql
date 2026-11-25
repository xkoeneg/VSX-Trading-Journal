-- Life Discipline Hub: the user's one challenge (setup, start date, what happened each day, saved
-- presets). Run once in the Supabase SQL Editor; safe to run again.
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
