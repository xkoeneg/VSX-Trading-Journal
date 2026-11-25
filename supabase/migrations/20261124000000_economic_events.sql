-- Economic-calendar events that already printed an actual, kept per user so a past day can still
-- be read after the feed moves on (and survives clearing the browser or changing device).
create table if not exists public.economic_events (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null,
  source text not null check (source in ('myfxbook', 'forexfactory')),
  at timestamptz not null,
  event jsonb not null,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

create index if not exists economic_events_user_at_idx on public.economic_events (user_id, at desc);

alter table public.economic_events enable row level security;

create policy "economic_events_select_own" on public.economic_events
  for select using (user_id = auth.uid());
create policy "economic_events_insert_own" on public.economic_events
  for insert with check (user_id = auth.uid());
create policy "economic_events_update_own" on public.economic_events
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "economic_events_delete_own" on public.economic_events
  for delete using (user_id = auth.uid());
