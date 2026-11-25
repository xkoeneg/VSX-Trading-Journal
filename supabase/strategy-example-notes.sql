-- The notes under a strategy's example pictures: what the examples are for. Run once, after
-- playbook-strategies.sql. Until it is run, saving a strategy fails (the app now sends this column).
alter table public.playbook_strategies add column if not exists example_notes text;
