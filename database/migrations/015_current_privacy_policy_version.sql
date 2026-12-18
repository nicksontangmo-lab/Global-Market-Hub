-- Keep signup acceptance checks aligned with the privacy policy shown by the app.
-- Preserve the hardened role handling from migration 012.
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
     or new.raw_user_meta_data->>'privacy_policy_version' is distinct from '2026-12-17' then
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
