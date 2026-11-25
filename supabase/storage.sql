-- VSX Trading Journal — chart screenshot storage (Phase 8).
-- Run this in the same Supabase project: SQL Editor → New query → paste → Run.
-- Safe to run again, and it also UPDATES the bucket if you already ran an older version.

-- A PRIVATE bucket. Pictures are stored exactly as uploaded, so this bucket sets no size limit
-- and no file-type limit of its own. (Supabase still has one project-wide upload limit:
-- Project Settings → Storage. The free plan also has a total storage quota.)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('trade-screenshots', 'trade-screenshots', false, null, null)
on conflict (id) do update
  set public = false,
      file_size_limit = null,
      allowed_mime_types = null;

-- Files live in a folder named after the user's id ("<user id>/<file>"): you can only
-- see, add and delete files inside your own folder.
drop policy if exists "screenshots: read own" on storage.objects;
create policy "screenshots: read own" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'trade-screenshots'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "screenshots: add own" on storage.objects;
create policy "screenshots: add own" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'trade-screenshots'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "screenshots: delete own" on storage.objects;
create policy "screenshots: delete own" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'trade-screenshots'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
