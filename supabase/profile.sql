-- Profile: display name, avatar (a collection avatar or an uploaded photo) and "hide email".
-- Run this ONCE in the Supabase SQL Editor (safe to run again). Run it BEFORE saving a profile,
-- otherwise saving says "Couldn't save your profile".

create table if not exists public.user_profile (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  display_name text check (display_name is null or length(trim(display_name)) between 1 and 24),
  avatar_kind text not null default 'preset' check (avatar_kind in ('preset', 'photo')),
  avatar_preset text not null default 'hoodie',
  -- Path of the photo in the private "profile-photos" bucket.
  avatar_path text,
  hide_email boolean not null default false
);
alter table public.user_profile enable row level security;
drop policy if exists "user_profile: own row" on public.user_profile;
create policy "user_profile: own row" on public.user_profile
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Private bucket for the photos; each user can only touch their own folder.
insert into storage.buckets (id, name, public)
values ('profile-photos', 'profile-photos', false)
on conflict (id) do nothing;

drop policy if exists "profile-photos: own folder" on storage.objects;
create policy "profile-photos: own folder" on storage.objects
  for all to authenticated
  using (
    bucket_id = 'profile-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'profile-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
