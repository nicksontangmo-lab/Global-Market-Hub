-- Never grant administrator privileges from user-controlled signup metadata.
-- The initial admin must be provisioned separately by a trusted operator.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_role text := coalesce(new.raw_user_meta_data->>'role', 'buyer');
begin
  if new.raw_user_meta_data->>'privacy_policy_accepted' is distinct from 'true'
     or new.raw_user_meta_data->>'privacy_policy_version' is distinct from '2026-12-09' then
    raise exception 'Accept the current Privacy and Confidentiality Policy before creating an account.'
      using errcode = 'check_violation';
  end if;

  insert into public.profiles(
    id, full_name, email, role, privacy_policy_accepted_at, privacy_policy_version
  ) values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    new.email,
    case when requested_role = 'seller' then 'seller' else 'buyer' end,
    now(),
    new.raw_user_meta_data->>'privacy_policy_version'
  ) on conflict (id) do nothing;

  if requested_role = 'seller' then
    insert into public.sellers(id) values(new.id) on conflict (id) do nothing;
  end if;
  return new;
end;
$$;

-- Sub-admins must use the permission-checked server API. Direct Data API
-- requests must not treat every sub-admin as an unrestricted staff member.
create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  )
$$;

-- Platform settings may contain operational data. Restrict direct Data API reads
-- to admins; the API's service role remains server-side and separately guarded.
drop policy if exists "Public settings read" on public.platform_settings;
drop policy if exists "Admin settings read" on public.platform_settings;
create policy "Admin settings read" on public.platform_settings
  for select to authenticated
  using (exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  ));

revoke all on public.platform_settings from anon;

-- Public enquiry creation goes through the validated, rate-limited API.
revoke insert on public.enquiries from anon, authenticated;
