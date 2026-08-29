-- Sahiwal Dairy Shop — Supabase schema
-- Run this once in your Supabase project's SQL Editor (Dashboard -> SQL Editor -> New query).

-- 1. Staff profiles: one row per staff member, linked to their Supabase Auth account.
create table if not exists staff_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  name text not null,
  role text default 'Store Manager',
  is_admin boolean not null default false,
  phone text,
  shift_start text default '09:00',
  shift_end text default '17:00',
  created_at timestamptz default now()
);

-- 2. Shop data: a single shared row holding the products list and full sales log as JSON.
--    Kept as one JSON blob (like the earlier prototype) to keep the app simple —
--    this is fine at dairy-shop scale (a few thousand sales rows is trivial JSON size).
create table if not exists shop_data (
  id int primary key default 1,
  payload jsonb not null default '{"products": [], "sales": []}'::jsonb,
  updated_at timestamptz default now()
);

-- 3. Security-definer helper so RLS policies can check "is the current user an admin?"
--    without triggering infinite recursion (a policy on staff_profiles can't safely
--    query staff_profiles directly — this function bypasses RLS internally to check).
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select coalesce((select is_admin from staff_profiles where id = auth.uid()), false);
$$;

-- 4. Enable Row Level Security on both tables.
alter table staff_profiles enable row level security;
alter table shop_data enable row level security;

-- 5. staff_profiles policies
--    Any signed-in staff member can see the full staff list (needed for the
--    "sales by staff" chart and the login-ID-free staff list in the app).
drop policy if exists "read all profiles" on staff_profiles;
create policy "read all profiles" on staff_profiles
  for select using (auth.role() = 'authenticated');

--    A user can create their own profile row the first time they log in.
--    An admin can also pre-create a profile row for someone else (used when
--    the admin adds a new staff member's UID in the app's Staff tab).
drop policy if exists "insert own or admin" on staff_profiles;
create policy "insert own or admin" on staff_profiles
  for insert with check (auth.uid() = id or public.is_admin());

--    A user can update their own row; an admin can update anyone's.
drop policy if exists "update own or admin" on staff_profiles;
create policy "update own or admin" on staff_profiles
  for update using (auth.uid() = id or public.is_admin());

--    Only an admin can remove a staff profile.
drop policy if exists "admin delete" on staff_profiles;
create policy "admin delete" on staff_profiles
  for delete using (public.is_admin());

-- 6. shop_data policies — any signed-in staff member can read and write the
--    shared inventory/sales blob (manager needs to log sales; admin needs to
--    manage inventory). Access control between manager/admin *views* is handled
--    in the app UI, driven by is_admin — this keeps the schema simple.
drop policy if exists "read shop data" on shop_data;
create policy "read shop data" on shop_data
  for select using (auth.role() = 'authenticated');

drop policy if exists "write shop data" on shop_data;
create policy "write shop data" on shop_data
  for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

-- 7. Realtime: let the app subscribe to live changes on shop_data so every
--    device sees new sales/stock updates instantly.
alter publication supabase_realtime add table shop_data;
