-- VSX Trading Journal — read-only sharing (viewer passcodes).
-- Run this in the Supabase SQL Editor: New query → paste → Run. Safe to run again.
--
-- How it works
--   * Each user has ONE row in share_settings: an Investor code, a Friend code and ONE master password.
--   * The two codes are different, the master password is the same for both (it is stored hashed:
--     nobody can read it back, you can only set a new one).
--   * A viewer does NOT have an account. They type a code + the master password on the login
--     screen ("Have a viewer passcode?"). The database checks both and returns a read-only
--     snapshot of the journal:
--       - Investor: everything numeric (P&L in dollars, R, risk) plus the account name.
--       - Friend:   R only (no dollars, no risk, no account).
--     Both see: symbol, side, open / close time, the trade's number and outcome.
--       + ONE picture per trade: its Execution/Result screenshot (the first one), when it has one.
--     Nobody sees: session, setups, rules, confluences, mistakes, notes, lessons, emotions,
--     prices, size, or any other chart screenshot.
--   * The table itself can't be touched from the app: no policies, every read / write goes
--     through the functions below.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.share_settings (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  investor_code text unique check (investor_code is null or investor_code ~ '^[A-Z0-9]{8}$'),
  friend_code text unique check (friend_code is null or friend_code ~ '^[A-Z0-9]{8}$'),
  -- bcrypt hash of the master password; null = not set yet (nobody can open the preview).
  master_hash text,
  updated_at timestamptz not null default now()
);

-- RLS on with NO policy: the app can't read or write this table directly.
alter table public.share_settings enable row level security;
revoke all on public.share_settings from anon, authenticated;

-- 8 characters from 32 (no 0 / O / 1 / I, so a code is easy to read out loud).
create or replace function public.share_random_code()
returns text
language plpgsql
volatile
set search_path = public, extensions
as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  bytes bytea := gen_random_bytes(8);
  result text := '';
  i int;
begin
  for i in 0..7 loop
    result := result || substr(alphabet, (get_byte(bytes, i) % 32) + 1, 1);
  end loop;
  return result;
end;
$$;
revoke all on function public.share_random_code() from public, anon, authenticated;

-- What the owner sees in Profile → Privacy & sharing.
create or replace function public.share_get()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  s public.share_settings;
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  select * into s from public.share_settings where user_id = auth.uid();
  if not found then
    return jsonb_build_object('investorCode', null, 'friendCode', null, 'hasMaster', false);
  end if;
  return jsonb_build_object(
    'investorCode', s.investor_code,
    'friendCode', s.friend_code,
    'hasMaster', s.master_hash is not null
  );
end;
$$;

-- A new code for 'investor' or 'friend' (the old one stops working at once). Returns the code.
create or replace function public.share_regenerate(p_role text)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  uid uuid := auth.uid();
  code text;
  tries int := 0;
begin
  if uid is null then
    raise exception 'not signed in';
  end if;
  if p_role not in ('investor', 'friend') then
    raise exception 'role must be investor or friend';
  end if;
  insert into public.share_settings (user_id) values (uid) on conflict (user_id) do nothing;

  loop
    code := public.share_random_code();
    tries := tries + 1;
    -- A code is never reused by anyone, in either column.
    continue when exists (
      select 1 from public.share_settings where investor_code = code or friend_code = code
    ) and tries < 20;

    if p_role = 'investor' then
      update public.share_settings set investor_code = code, updated_at = now() where user_id = uid;
    else
      update public.share_settings set friend_code = code, updated_at = now() where user_id = uid;
    end if;
    return code;
  end loop;
end;
$$;

-- Turns one code off (nobody can use it any more until a new one is made).
create or replace function public.share_revoke(p_role text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  if p_role = 'investor' then
    update public.share_settings set investor_code = null, updated_at = now() where user_id = auth.uid();
  elsif p_role = 'friend' then
    update public.share_settings set friend_code = null, updated_at = now() where user_id = auth.uid();
  else
    raise exception 'role must be investor or friend';
  end if;
end;
$$;

-- Sets (or changes) the ONE master password used with both codes.
create or replace function public.share_set_master(p_password text)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not signed in';
  end if;
  if p_password is null or length(p_password) < 6 or length(p_password) > 72 then
    raise exception 'the master password needs 6 to 72 characters';
  end if;
  insert into public.share_settings (user_id, master_hash)
  values (uid, crypt(p_password, gen_salt('bf')))
  on conflict (user_id) do update
    set master_hash = excluded.master_hash, updated_at = now();
end;
$$;

-- True while the user has a code on AND a master password (used by the photo policy below).
create or replace function public.share_is_on(p_user text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.share_settings s
    where s.user_id::text = p_user
      and s.master_hash is not null
      and (s.investor_code is not null or s.friend_code is not null)
  );
$$;

-- The viewer's door. Returns null for a wrong code OR a wrong password (it never says which),
-- after a short pause so guessing is slow.
create or replace function public.viewer_snapshot(p_code text, p_password text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  c text := upper(regexp_replace(coalesce(p_code, ''), '\s', '', 'g'));
  s public.share_settings;
  v_role text;
  v_investor boolean;
  v_owner jsonb;
  v_trades jsonb;
begin
  select * into s from public.share_settings
  where c <> '' and (investor_code = c or friend_code = c)
  limit 1;

  if not found
     or s.master_hash is null
     or crypt(coalesce(p_password, ''), s.master_hash) <> s.master_hash then
    perform pg_sleep(1.2);
    return null;
  end if;

  v_investor := s.investor_code = c;
  v_role := case when v_investor then 'investor' else 'friend' end;

  select jsonb_build_object(
    'name', coalesce(nullif(trim(p.display_name), ''), 'Trader'),
    'avatarKind', p.avatar_kind,
    'avatarPreset', p.avatar_preset,
    'avatarPath', case when p.avatar_kind = 'photo' then p.avatar_path end
  ) into v_owner
  from public.user_profile p where p.user_id = s.user_id;

  if v_owner is null then
    v_owner := jsonb_build_object(
      'name', 'Trader', 'avatarKind', 'preset', 'avatarPreset', 'hoodie', 'avatarPath', null
    );
  end if;

  select coalesce(jsonb_agg(to_jsonb(x) order by x.opened_at desc), '[]'::jsonb) into v_trades
  from (
    select
      t.id,
      t.trade_number,
      t.symbol,
      t.side,
      t.opened_at,
      t.closed_at,
      case when t.risk is not null and t.risk > 0 then round(t.pnl / t.risk, 2) end as r,
      case when t.pnl > 0 then 'Win' when t.pnl < 0 then 'Loss' else 'BE' end as outcome,
      case when v_investor then t.pnl end as pnl,
      case when v_investor then t.risk end as risk,
      case when v_investor then a.name end as account,
      -- Path of the trade's Execution/Result picture (the first one), null when it has none.
      (
        select ts.path from public.trade_screenshots ts
        where ts.trade_id = t.id and ts.timeframe = 'result'
        order by ts.position, ts.created_at, ts.id
        limit 1
      ) as shot
    from public.trades t
    join public.accounts a on a.id = t.account_id
    where t.user_id = s.user_id
    order by t.opened_at desc
    limit 5000
  ) x;

  return jsonb_build_object('role', v_role, 'owner', v_owner, 'trades', v_trades);
end;
$$;

-- Who may call what.
revoke all on function public.share_get() from public, anon;
revoke all on function public.share_regenerate(text) from public, anon;
revoke all on function public.share_revoke(text) from public, anon;
revoke all on function public.share_set_master(text) from public, anon;
revoke all on function public.share_is_on(text) from public;
revoke all on function public.viewer_snapshot(text, text) from public;

grant execute on function public.share_get() to authenticated;
grant execute on function public.share_regenerate(text) to authenticated;
grant execute on function public.share_revoke(text) to authenticated;
grant execute on function public.share_set_master(text) to authenticated;
grant execute on function public.share_is_on(text) to anon, authenticated;
grant execute on function public.viewer_snapshot(text, text) to anon, authenticated;

-- The owner's profile photo can be shown to a viewer (only while sharing is on). The app only
-- learns the photo's path after the code and the master password were accepted.
drop policy if exists "profile-photos: shared viewers" on storage.objects;
create policy "profile-photos: shared viewers" on storage.objects
  for select to anon
  using (
    bucket_id = 'profile-photos'
    and public.share_is_on((storage.foldername(name))[1])
  );

-- True when `p_name` (a path in the trade-screenshots bucket) is an Execution/Result picture, or its
-- small preview, of a user who has sharing on. Nothing else in that bucket is ever opened to a viewer.
create or replace function public.share_shot_ok(p_name text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.share_is_on((storage.foldername(p_name))[1])
    and exists (
      select 1 from public.trade_screenshots ts
      where ts.timeframe = 'result'
        and (
          ts.path = p_name
          or regexp_replace(ts.path, '\.[^./]+$', '') || '.thumb.jpg' = p_name
        )
    );
$$;
revoke all on function public.share_shot_ok(text) from public;
grant execute on function public.share_shot_ok(text) to anon, authenticated;

-- A viewer can get a link to those pictures (only after the code and the master password were
-- accepted, because only then does the app learn a path).
drop policy if exists "trade-screenshots: shared viewers" on storage.objects;
create policy "trade-screenshots: shared viewers" on storage.objects
  for select to anon
  using (
    bucket_id = 'trade-screenshots'
    and public.share_shot_ok(name)
  );
