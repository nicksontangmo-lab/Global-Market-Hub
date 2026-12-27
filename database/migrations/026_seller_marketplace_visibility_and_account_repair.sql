-- Keep seller accounts and their listings manageable after approval. Hiding a
-- shop is reversible by its owner and does not suspend sign-in or remove data.
alter table public.sellers
  add column if not exists marketplace_visible boolean not null default true;

create index if not exists profiles_role_created_at_idx
  on public.profiles(role, created_at desc);
create index if not exists sellers_marketplace_visible_idx
  on public.sellers(marketplace_visible);

-- Restore profiles that were not created by older Auth signup triggers. Role is
-- derived only from the public seller signup choice; admin roles are never
-- copied from user controlled Auth metadata.
insert into public.profiles(id, full_name, email, phone, role, seller_status, privacy_policy_accepted_at, privacy_policy_version, created_at)
select u.id,
  left(trim(coalesce(u.raw_user_meta_data->>'full_name', '')), 100),
  u.email,
  nullif(left(trim(coalesce(u.raw_user_meta_data->>'phone', '')), 40), ''),
  case when u.raw_user_meta_data->>'role' = 'seller' then 'seller' else 'buyer' end,
  'pending',
  case when u.raw_user_meta_data->>'privacy_policy_accepted' = 'true' then u.created_at else null end,
  nullif(u.raw_user_meta_data->>'privacy_policy_version', ''),
  u.created_at
from auth.users u
where not exists (select 1 from public.profiles p where p.id = u.id);

-- Repair seller records for accounts created before application details were
-- fully persisted. Existing seller data is never overwritten.
insert into public.sellers(id, business_name, business_description, address, phone)
select p.id,
  nullif(left(upper(trim(coalesce(u.raw_user_meta_data->>'business_name', ''))), 140), ''),
  nullif(left(trim(coalesce(u.raw_user_meta_data->>'business_description', '')), 1000), ''),
  nullif(left(trim(coalesce(u.raw_user_meta_data->>'address', '')), 300), ''),
  coalesce(p.phone, nullif(left(trim(coalesce(u.raw_user_meta_data->>'phone', '')), 40), ''))
from public.profiles p
left join auth.users u on u.id = p.id
where p.role = 'seller'
on conflict (id) do nothing;

-- A listing is public only while its seller is approved and has enabled their
-- shop. Enquiry and order RPCs already use this function too.
create or replace function public.is_active_seller(p_seller_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles p
    join public.sellers s on s.id = p.id
    where p.id = p_seller_id and p.role = 'seller'
      and p.seller_status = 'active' and s.marketplace_visible
  )
$$;
revoke all on function public.is_active_seller(uuid) from public;
grant execute on function public.is_active_seller(uuid) to anon, authenticated;

create or replace function public.admin_set_seller_visibility(p_user_id uuid, p_visible boolean)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not public.has_marketplace_permission('sellers') then
    raise exception 'Seller management permission required' using errcode = '42501';
  end if;
  update public.sellers s set marketplace_visible = p_visible
  from public.profiles p
  where s.id = p_user_id and p.id = s.id and p.role = 'seller' and p.seller_status = 'active';
  if not found then raise exception 'Active seller account not found'; end if;
  return p_visible;
end
$$;
revoke all on function public.admin_set_seller_visibility(uuid, boolean) from public;
grant execute on function public.admin_set_seller_visibility(uuid, boolean) to authenticated;

create or replace function public.seller_set_marketplace_visibility(p_visible boolean)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or not exists (
    select 1 from public.profiles where id = auth.uid() and role = 'seller' and seller_status = 'active'
  ) then
    raise exception 'An active seller account is required' using errcode = '42501';
  end if;
  update public.sellers set marketplace_visible = p_visible where id = auth.uid();
  if not found then raise exception 'Seller profile not found'; end if;
  return p_visible;
end
$$;
revoke all on function public.seller_set_marketplace_visibility(boolean) from public;
grant execute on function public.seller_set_marketplace_visibility(boolean) to authenticated;

-- Admin approval or re-approval makes an account visible; hiding from the admin
-- screen uses admin_set_seller_visibility and leaves seller_status active.
create or replace function public.admin_set_seller_status(p_user_id uuid, p_status text, p_remove boolean default false)
returns jsonb language plpgsql security definer set search_path = public as $$
declare updated_profile public.profiles%rowtype;
begin
  if not public.has_marketplace_permission('sellers') then
    raise exception 'Seller management permission required' using errcode = '42501';
  end if;
  if p_status not in ('pending', 'active', 'suspended', 'rejected') then raise exception 'Invalid seller status'; end if;
  update public.profiles set
    seller_status = case when p_remove then 'rejected' else p_status end,
    role = case when p_remove then 'buyer' else role end,
    permissions = case when p_remove then '{}'::text[] else permissions end
  where id = p_user_id and role = 'seller' returning * into updated_profile;
  if not found then raise exception 'Seller account not found'; end if;
  update public.sellers set
    approval_status = case when p_remove then 'rejected' when p_status = 'active' then 'approved' else p_status end,
    marketplace_visible = case when p_remove or p_status in ('suspended', 'rejected') then false when p_status = 'active' then true else marketplace_visible end,
    approved_by = auth.uid(), approved_at = now()
  where id = p_user_id;
  if p_remove or p_status in ('suspended', 'rejected') then
    update public.products set status = case when p_remove then 'removed' else 'hidden' end
    where seller_id = p_user_id and (p_remove or status = 'active');
  end if;
  return to_jsonb(updated_profile);
end
$$;
revoke all on function public.admin_set_seller_status(uuid, text, boolean) from public;
grant execute on function public.admin_set_seller_status(uuid, text, boolean) to authenticated;
