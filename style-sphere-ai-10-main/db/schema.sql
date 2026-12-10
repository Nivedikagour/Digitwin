-- Aurea — schema for auth profiles, wardrobe items and outfits.
-- Run this once in the Supabase SQL editor of project dnypjejczhvzjkbjbzfv.

-- ---------------------------------------------------------------- profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  avatar_mode text check (avatar_mode in ('video', 'describe')),
  avatar_video_path text,
  avatar_glb_path text,
  avatar_head_glb_path text,
  avatar_face_photo_path text,
  avatar_provider text,
  avatar_status text,
  avatar_job_id text,
  avatar_style text default 'realistic',
  avatar_skin_hex text,
  height_cm numeric,
  weight_kg numeric,
  chest_cm numeric,
  waist_cm numeric,
  hips_cm numeric,
  shoulder_cm numeric,
  body_shape text,
  skin_tone text,
  face_shape text,
  eye_shape text,
  eye_color text,
  hair_style text,
  hair_color text,
  facial_features text,
  gender text,
  style_prefs text[] default '{}',
  avoid_colors text[] default '{}',
  onboarded boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles add column if not exists face_shape text;
alter table public.profiles add column if not exists eye_shape text;
alter table public.profiles add column if not exists eye_color text;
alter table public.profiles add column if not exists hair_style text;
alter table public.profiles add column if not exists hair_color text;
alter table public.profiles add column if not exists facial_features text;

grant select, insert, update, delete on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;

drop policy if exists "own profile select" on public.profiles;
create policy "own profile select" on public.profiles
  for select to authenticated using (auth.uid() = id);
drop policy if exists "own profile insert" on public.profiles;
create policy "own profile insert" on public.profiles
  for insert to authenticated with check (auth.uid() = id);
drop policy if exists "own profile update" on public.profiles;
create policy "own profile update" on public.profiles
  for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

-- auto-create a profile row on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, new.raw_user_meta_data ->> 'full_name')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- --------------------------------------------------------- wardrobe_items
create table if not exists public.wardrobe_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  brand text,
  category text not null default 'Upper Wear',
  color text,
  swatch text,
  season text,
  fabric text,
  pattern text,
  image_path text,
  bg_removed boolean not null default false,
  worn integer not null default 0,
  favorite boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists wardrobe_items_user_idx on public.wardrobe_items (user_id, created_at desc);

grant select, insert, update, delete on public.wardrobe_items to authenticated;
grant all on public.wardrobe_items to service_role;
alter table public.wardrobe_items enable row level security;

drop policy if exists "own items" on public.wardrobe_items;
create policy "own items" on public.wardrobe_items
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ----------------------------------------------------------------- outfits
create table if not exists public.outfits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  worn_on date,
  place text,
  weather text,
  mood text,
  item_ids uuid[] default '{}',
  pieces text[] default '{}',
  why text,
  created_at timestamptz not null default now()
);
create index if not exists outfits_user_idx on public.outfits (user_id, created_at desc);

grant select, insert, update, delete on public.outfits to authenticated;
grant all on public.outfits to service_role;
alter table public.outfits enable row level security;

drop policy if exists "own outfits" on public.outfits;
create policy "own outfits" on public.outfits
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ----------------------------------------------------------------- storage
insert into storage.buckets (id, name, public)
values ('wardrobe', 'wardrobe', true)
on conflict (id) do nothing;

drop policy if exists "wardrobe read" on storage.objects;
create policy "wardrobe read" on storage.objects
  for select using (bucket_id = 'wardrobe');

drop policy if exists "wardrobe write own folder" on storage.objects;
create policy "wardrobe write own folder" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'wardrobe' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "wardrobe update own folder" on storage.objects;
create policy "wardrobe update own folder" on storage.objects
  for update to authenticated
  using (bucket_id = 'wardrobe' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "wardrobe delete own folder" on storage.objects;
create policy "wardrobe delete own folder" on storage.objects
  for delete to authenticated
  using (bucket_id = 'wardrobe' and (storage.foldername(name))[1] = auth.uid()::text);
