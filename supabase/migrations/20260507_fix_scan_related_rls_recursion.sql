-- Fix recursive RLS when creating scans or reading scan reports.
-- Run this after 20260507_fix_profiles_rls_recursion.sql.
--
-- This version uses SECURITY DEFINER admin checks so scan policies can allow
-- platform admins to audit all scans without causing profiles-policy recursion.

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

do $$
declare
  policy_record record;
begin
  for policy_record in
    select policyname, tablename
    from pg_policies
    where schemaname = 'public'
      and tablename in ('scans', 'scan_results')
  loop
    execute format('drop policy if exists %I on public.%I', policy_record.policyname, policy_record.tablename);
  end loop;
end $$;

create policy "Users can create own scans"
on public.scans
for insert
to authenticated
with check (
  user_id = auth.uid()
);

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

create policy "Users can read own scan results and admins can read all results"
on public.scan_results
for select
to authenticated
using (
  public.current_user_is_admin()
  or
  exists (
    select 1
    from public.scans
    where scans.id = scan_results.scan_id
      and scans.user_id = auth.uid()
  )
);

create policy "Users can create results for own scans"
on public.scan_results
for insert
to authenticated
with check (
  exists (
    select 1
    from public.scans
    where scans.id = scan_results.scan_id
      and scans.user_id = auth.uid()
  )
);

create policy "Users can update results for own scans and admins can update all results"
on public.scan_results
for update
to authenticated
using (
  public.current_user_is_admin()
  or
  exists (
    select 1
    from public.scans
    where scans.id = scan_results.scan_id
      and scans.user_id = auth.uid()
  )
)
with check (
  public.current_user_is_admin()
  or
  exists (
    select 1
    from public.scans
    where scans.id = scan_results.scan_id
      and scans.user_id = auth.uid()
  )
);
