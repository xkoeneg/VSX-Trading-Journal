-- VSX Trading Journal - colours and order for the Setup / Confluence / Mistake lists.
-- Run ONCE in Supabase: SQL Editor -> New query -> paste -> Run. Safe to run again.

-- 1) A colour (a name from the app's palette, "none" = plain) and a place in the list.
alter table public.journal_options
  add column if not exists color text not null default 'none',
  add column if not exists position integer not null default 0;

-- 2) Give the choices you already have an order (oldest first), only where none was set yet.
with ranked as (
  select id, row_number() over (partition by user_id, kind order by created_at, id) - 1 as pos
  from public.journal_options
)
update public.journal_options o
set position = r.pos
from ranked r
where o.id = r.id
  and not exists (
    select 1 from public.journal_options x
    where x.user_id = o.user_id and x.kind = o.kind and x.position > 0
  );

-- 3) The list now shows only saved choices, so bring in names your trades already use.
insert into public.journal_options (user_id, kind, name, position)
select u.user_id, u.kind, u.name,
  coalesce(
    (select max(j.position) + 1 from public.journal_options j
     where j.user_id = u.user_id and j.kind = u.kind), 0)
  + row_number() over (partition by u.user_id, u.kind order by u.name) - 1
from (
  select distinct user_id, 'setup' as kind, unnest(setups) as name from public.trades
  union
  select distinct user_id, 'confluence', unnest(confluences) from public.trades
  union
  select distinct user_id, 'mistake', unnest(mistakes) from public.trades
) u
where length(trim(u.name)) > 0
on conflict (user_id, kind, name) do nothing;
