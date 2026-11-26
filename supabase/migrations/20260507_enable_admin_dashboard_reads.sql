-- Enable admin dashboard reads for normal users and their reports.
-- Run this in Supabase SQL Editor after making at least one profile role = 'admin'.
--
-- Why this exists:
-- The app uses the authenticated anon client, so Row Level Security still
-- applies. Without these policies, an admin can see only their own profile,
-- which makes the admin dashboard show Total Users = 1.

alter table public.profiles enable row level security;
alter table public.scans enable row level security;
alter table public.scan_results enable row level security;

create or replace function public.current_user_is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

grant execute on function public.current_user_is_admin() to authenticated;

drop policy if exists "Users can read own profile" on public.profiles;
drop policy if exists "Users can read own profile and admins can read all profiles" on public.profiles;
drop policy if exists "Users can create own profile" on public.profiles;
drop policy if exists "Users can update own profile" on public.profiles;
drop policy if exists "Users can update own profile and admins can manage roles" on public.profiles;

create policy "Users can read own profile and admins can read all profiles"
on public.profiles
for select
to authenticated
using (
  id = auth.uid()
  or public.current_user_is_admin()
);

create policy "Users can create own profile"
on public.profiles
for insert
to authenticated
with check (
  id = auth.uid()
);

create policy "Users can update own profile and admins can manage roles"
on public.profiles
for update
to authenticated
using (
  id = auth.uid()
  or public.current_user_is_admin()
)
with check (
  id = auth.uid()
  or public.current_user_is_admin()
);

drop policy if exists "Users can read own scans" on public.scans;
drop policy if exists "Users can read own scans and admins can read all scans" on public.scans;
drop policy if exists "Users can update own scans" on public.scans;
drop policy if exists "Users can update own scans and admins can update all scans" on public.scans;

create policy "Users can read own scans and admins can read all scans"
on public.scans
for select
to authenticated
using (
  user_id = auth.uid()
  or public.current_user_is_admin()
);

create policy "Users can update own scans and admins can update all scans"
on public.scans
for update
to authenticated
using (
  user_id = auth.uid()
  or public.current_user_is_admin()
)
with check (
  user_id = auth.uid()
  or public.current_user_is_admin()
);

drop policy if exists "Users can read own scan results" on public.scan_results;
drop policy if exists "Users can read own scan results and admins can read all results" on public.scan_results;

create policy "Users can read own scan results and admins can read all results"
on public.scan_results
for select
to authenticated
using (
  public.current_user_is_admin()
  or exists (
    select 1
    from public.scans
    where scans.id = scan_results.scan_id
      and scans.user_id = auth.uid()
  )
);
