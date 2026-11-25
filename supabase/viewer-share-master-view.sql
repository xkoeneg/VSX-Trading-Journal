-- Lets the owner VIEW the master password they saved (Profile → Privacy & sharing → Master).
-- Run AFTER viewer-share.sql. Safe to run more than once.
--
-- The viewers' check is unchanged: share_set_master still stores the hash and viewer_snapshot
-- still compares against it. This only adds a second copy that the owner (and only the owner) can
-- read back. The table has RLS on and NO policy, so nobody can touch it directly; the two
-- functions below are the only door, and both work on auth.uid() alone.

create table if not exists public.share_master_view (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  password   text not null,
  updated_at timestamptz not null default now()
);

alter table public.share_master_view enable row level security;
revoke all on public.share_master_view from anon, authenticated;

-- Saves the password: the existing function hashes it (and checks it), then the copy is kept.
create or replace function public.share_master_save(p_password text)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;

  perform public.share_set_master(p_password);

  insert into public.share_master_view (user_id, password, updated_at)
  values (auth.uid(), p_password, now())
  on conflict (user_id)
  do update set password = excluded.password, updated_at = now();
end;
$$;

-- The owner's saved password, or null when there is none (e.g. set before this file was run).
create or replace function public.share_master_get()
returns text
language sql
security definer
set search_path = public
stable
as $$
  select password from public.share_master_view where user_id = auth.uid();
$$;

revoke all on function public.share_master_save(text) from public, anon;
revoke all on function public.share_master_get() from public, anon;
grant execute on function public.share_master_save(text) to authenticated;
grant execute on function public.share_master_get() to authenticated;
