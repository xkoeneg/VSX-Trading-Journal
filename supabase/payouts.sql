-- VSX Trading Journal - payouts + violated flag.
-- Run ONCE in Supabase: SQL Editor -> New query -> paste -> Run. Safe to run again.
-- Run it BEFORE using the new app version, otherwise loading/saving accounts will fail.

-- Manual "violated" flag (a rule break the app can't see). Cleared by a reset payout.
alter table public.accounts
  add column if not exists violated boolean not null default false;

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
