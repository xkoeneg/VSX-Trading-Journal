-- VSX Trading Journal - move each trade's single screenshot into the new per-timeframe table.
-- Run ONCE in Supabase AFTER trade-journal.sql: SQL Editor -> New query -> paste -> Run. Safe to run again.
-- Run it BEFORE using the new app version.

do $$
begin
  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'trades' and column_name = 'screenshot_url') then
    -- Every old screenshot becomes an "Execution/Result" screenshot (same file, nothing is re-uploaded).
    insert into public.trade_screenshots (user_id, trade_id, timeframe, path)
    select t.user_id, t.id, 'result', t.screenshot_url
    from public.trades t
    where t.screenshot_url is not null
      and not exists (
        select 1 from public.trade_screenshots s where s.trade_id = t.id and s.path = t.screenshot_url
      );
    alter table public.trades drop column screenshot_url;
  end if;
end $$;
