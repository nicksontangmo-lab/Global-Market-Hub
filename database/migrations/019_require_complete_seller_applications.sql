-- Enforce the seller application fields at the trusted database boundary.
-- Existing profiles and seller records are preserved; this only changes new signups.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_role text := coalesce(new.raw_user_meta_data->>'role', 'buyer');
  full_name_value text := left(trim(coalesce(new.raw_user_meta_data->>'full_name', '')), 100);
  phone_value text := nullif(left(trim(coalesce(new.raw_user_meta_data->>'phone', '')), 40), '');
  business_name_value text := upper(left(trim(coalesce(new.raw_user_meta_data->>'business_name', '')), 140));
  business_description_value text := left(trim(coalesce(new.raw_user_meta_data->>'business_description', '')), 1000);
  address_value text := left(trim(coalesce(new.raw_user_meta_data->>'address', '')), 300);
begin
  if new.raw_user_meta_data->>'privacy_policy_accepted' is distinct from 'true'
     or new.raw_user_meta_data->>'privacy_policy_version' is distinct from '2026-12-17' then
    raise exception 'Accept the current Privacy and Confidentiality Policy before creating an account.'
      using errcode = 'check_violation';
  end if;

  if requested_role = 'seller' and (
    length(full_name_value) < 2
    or length(business_name_value) < 2
    or phone_value is null
    or phone_value !~ '^\+[1-9][0-9]{6,14}$'
    or length(business_description_value) < 2
    or length(address_value) < 2
  ) then
    raise exception 'Seller applications require a name, business name, valid international WhatsApp number, business description, and location.'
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
      business_name_value,
      business_description_value,
      address_value,
      phone_value
    ) on conflict (id) do nothing;
  end if;
  return new;
end;
$$;
