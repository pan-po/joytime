-- Profiles: one row per auth user, holding the display name and avatar shown
-- in every game. auth.users is not visible to clients, so this is what the
-- app reads. Rows are created by a trigger when an account is created; the
-- email column follows auth.users so an email change is reflected here.
-- Display names are unique, case-insensitively, across the whole platform.
-- Idempotent: safe to re-run in the SQL editor or via `supabase db push`.

create table if not exists public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  -- Null until the player sets one. 2 to 16 characters; see profileSchema.
  display_name text check (display_name is null or char_length(display_name) between 2 and 16),
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is
  'One row per auth user. display_name is unique (case-insensitive) and required before playing.';

-- Case-insensitive uniqueness: "Panpo" and "panpo" are the same name.
create unique index if not exists profiles_display_name_lower_idx
  on public.profiles (lower(display_name))
  where display_name is not null;

-- ---------------------------------------------------------------------------
-- Keep profiles in step with auth.users.
-- ---------------------------------------------------------------------------
create or replace function public.handle_auth_user_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (user_id, email, created_at)
  values (new.id, lower(new.email), coalesce(new.created_at, now()))
  on conflict (user_id) do update
    set email = excluded.email,
        updated_at = now();
  return new;
end;
$$;

revoke all on function public.handle_auth_user_change() from public;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_auth_user_change();

-- An email change confirmed by OTP updates auth.users.email; mirror it.
drop trigger if exists on_auth_user_email_changed on auth.users;
create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row
  when (old.email is distinct from new.email)
  execute function public.handle_auth_user_change();

-- Accounts that existed before this migration.
insert into public.profiles (user_id, email, created_at)
select id, lower(email), created_at
from auth.users
where email is not null
on conflict (user_id) do nothing;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- Everyone signed in may see who exists (opponent pickers, game rows).
-- Only the owner may update their own row, and only name and avatar: email is
-- owned by auth, and user_id must not change.
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;

drop policy if exists "profiles: read" on public.profiles;
create policy "profiles: read" on public.profiles
  for select to authenticated using (true);

drop policy if exists "profiles: update own" on public.profiles;
create policy "profiles: update own" on public.profiles
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Column-level guard: the owner can change name and avatar, nothing else.
revoke update on public.profiles from authenticated;
grant update (display_name, avatar_url, updated_at) on public.profiles to authenticated;

-- No insert/delete policies: the triggers above manage rows with security definer.

-- ---------------------------------------------------------------------------
-- Avatars: a public-read bucket. Each user may write only under their own id.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars',
  'avatars',
  true,
  2097152,
  array['image/png', 'image/jpeg', 'image/webp', 'image/gif']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "avatars: public read" on storage.objects;
create policy "avatars: public read" on storage.objects
  for select using (bucket_id = 'avatars');

drop policy if exists "avatars: owner write" on storage.objects;
create policy "avatars: owner write" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "avatars: owner update" on storage.objects;
create policy "avatars: owner update" on storage.objects
  for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "avatars: owner delete" on storage.objects;
create policy "avatars: owner delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
