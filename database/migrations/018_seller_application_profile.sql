-- Persist seller application details on the profile and seller record at signup
-- so administrators can review the application before enabling seller writes.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_role text := coalesce(new.raw_user_meta_data->>'role', 'buyer');
  full_name_value text := left(coalesce(new.raw_user_meta_data->>'full_name', ''), 100);
  phone_value text := nullif(left(trim(coalesce(new.raw_user_meta_data->>'phone', '')), 40), '');
begin
  if new.raw_user_meta_data->>'privacy_policy_accepted' is distinct from 'true'
     or new.raw_user_meta_data->>'privacy_policy_version' is distinct from '2026-12-17' then
    raise exception 'Accept the current Privacy and Confidentiality Policy before creating an account.'
      using errcode = 'check_violation';
  end if;

  if requested_role = 'seller' and (
    nullif(trim(coalesce(new.raw_user_meta_data->>'business_name', '')), '') is null
    or coalesce(new.raw_user_meta_data->>'phone', '') !~ '^\+[1-9][0-9]{6,14}$'
  ) then
    raise exception 'Seller applications require a business name and valid international WhatsApp number.'
      using errcode = 'check_violation';
  end if;

  insert into public.profiles(
    id, full_name, email, phone, role, privacy_policy_accepted_at, privacy_policy_version
  ) values (
    new.id,
    full_name_value,
    new.email,
    phone_value,
    case when requested_role = 'seller' then 'seller' else 'buyer' end,
    now(),
    new.raw_user_meta_data->>'privacy_policy_version'
  ) on conflict (id) do nothing;

  if requested_role = 'seller' then
    insert into public.sellers(id, business_name, business_description, address, phone)
    values (
      new.id,
      nullif(left(trim(coalesce(new.raw_user_meta_data->>'business_name', '')), 140), ''),
      nullif(left(trim(coalesce(new.raw_user_meta_data->>'business_description', '')), 3000), ''),
      nullif(left(trim(coalesce(new.raw_user_meta_data->>'address', '')), 300), ''),
      phone_value
    ) on conflict (id) do nothing;
  end if;
  return new;
end;
$$;
