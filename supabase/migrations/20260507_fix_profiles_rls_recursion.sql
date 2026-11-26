-- Fix: "infinite recursion detected in policy for relation profiles"
-- Run this in the Supabase SQL editor or with the Supabase CLI.
--
-- Important:
-- Do not call a helper from a profiles policy if that helper queries profiles.
-- A SECURITY DEFINER helper lets admin policies check the current user's role
-- without recursively applying the profiles RLS policy that called it.

alter table public.profiles enable row level security;

do $$
declare
  policy_record record;
begin
  for policy_record in
    select policyname
    from pg_policies
    where schemaname = 'public'
      and tablename = 'profiles'
  loop
    execute format('drop policy if exists %I on public.profiles', policy_record.policyname);
  end loop;
end $$;

drop function if exists public.is_admin();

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
