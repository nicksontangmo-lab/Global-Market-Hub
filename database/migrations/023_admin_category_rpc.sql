-- Allow authorized administrators to manage categories without opening direct
-- table writes to the public client. The function is the only write surface.
create or replace function public.admin_manage_category(
  p_action text,
  p_category_id uuid default null,
  p_name text default null,
  p_slug text default null,
  p_is_active boolean default null,
  p_sort_order integer default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  caller_role text;
  caller_permissions text[];
  category_row public.categories%rowtype;
  old_name text;
  product_count bigint;
  active_count bigint;
begin
  select role, permissions into caller_role, caller_permissions
  from public.profiles where id = auth.uid();
  if caller_role is null or not (
    caller_role = 'admin'
    or (caller_role = 'sub_admin' and coalesce(caller_permissions, '{}'::text[]) @> array['products'])
  ) then
    raise exception 'You do not have permission to manage categories' using errcode = '42501';
  end if;

  if p_action = 'list' then
    return coalesce((
      select jsonb_agg(to_jsonb(c) || jsonb_build_object('product_count', coalesce(pc.product_count, 0)) order by c.sort_order, c.name)
      from public.categories c
      left join (
        select category, count(*)::bigint as product_count from public.products group by category
      ) pc on pc.category = c.name
    ), '[]'::jsonb);
  end if;

  if p_action = 'create' then
    if p_name is null or length(btrim(p_name)) not between 2 and 80 then
      raise exception 'Category name must contain between 2 and 80 characters' using errcode = '22023';
    end if;
    if p_slug is null or p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or length(p_slug) > 80 then
      raise exception 'Category slug must use lowercase letters, numbers, and single hyphens' using errcode = '22023';
    end if;
    insert into public.categories(name, slug, is_active, sort_order)
    values (btrim(p_name), p_slug, coalesce(p_is_active, true), greatest(coalesce(p_sort_order, 0), 0))
    returning * into category_row;
    return to_jsonb(category_row) || jsonb_build_object('product_count', 0);
  end if;

  select * into category_row from public.categories where id = p_category_id for update;
  if not found then raise exception 'Category not found' using errcode = 'P0002'; end if;

  if p_action = 'update' then
    if p_sort_order is not null and p_sort_order < 0 then
      raise exception 'Display position must be zero or greater' using errcode = '22023';
    end if;
    if p_name is not null and length(btrim(p_name)) not between 2 and 80 then
      raise exception 'Category name must contain between 2 and 80 characters' using errcode = '22023';
    end if;
    if p_slug is not null and (p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or length(p_slug) > 80) then
      raise exception 'Category slug must use lowercase letters, numbers, and single hyphens' using errcode = '22023';
    end if;
    if p_is_active = false then
      perform pg_advisory_xact_lock(hashtext('global_market_hub_category_active_guard'));
      select count(*) into active_count from public.categories where is_active and id <> p_category_id;
      if active_count = 0 then raise exception 'Keep at least one active category' using errcode = '23514'; end if;
    end if;
    old_name := category_row.name;
    if p_name is not null and btrim(p_name) <> old_name then
      update public.products set category = btrim(p_name), updated_at = now() where category = old_name;
    end if;
    update public.categories set
      name = coalesce(nullif(btrim(p_name), ''), name),
      slug = coalesce(nullif(p_slug, ''), slug),
      is_active = coalesce(p_is_active, is_active),
      sort_order = coalesce(p_sort_order, sort_order)
    where id = p_category_id returning * into category_row;
    select count(*) into product_count from public.products where category = category_row.name;
    return to_jsonb(category_row) || jsonb_build_object('product_count', product_count);
  end if;

  if p_action = 'delete' then
    select count(*) into product_count from public.products where category = category_row.name;
    if product_count > 0 then raise exception 'Reassign products before deleting this category' using errcode = '23503'; end if;
    if category_row.is_active then
      perform pg_advisory_xact_lock(hashtext('global_market_hub_category_active_guard'));
      select count(*) into active_count from public.categories where is_active and id <> p_category_id;
      if active_count = 0 then raise exception 'Keep at least one active category' using errcode = '23514'; end if;
    end if;
    delete from public.categories where id = p_category_id;
    return jsonb_build_object('deleted', true, 'id', p_category_id);
  end if;

  raise exception 'Unsupported category action' using errcode = '22023';
end;
$$;

revoke all on function public.admin_manage_category(text, uuid, text, text, boolean, integer) from public, anon;
grant execute on function public.admin_manage_category(text, uuid, text, text, boolean, integer) to authenticated;

create or replace function public.get_marketplace_active()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select value = 'true'::jsonb from public.platform_settings where key = 'marketplace_active'), true)
$$;

create or replace function public.set_marketplace_active(p_active boolean)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or not exists(select 1 from public.profiles where id = auth.uid() and role = 'admin') then
    raise exception 'Only the main administrator can change marketplace availability' using errcode = '42501';
  end if;
  insert into public.platform_settings(key, value, updated_at)
  values ('marketplace_active', to_jsonb(coalesce(p_active, false)), now())
  on conflict (key) do update set value = excluded.value, updated_at = excluded.updated_at;
  return coalesce(p_active, false);
end;
$$;

revoke all on function public.get_marketplace_active() from public;
grant execute on function public.get_marketplace_active() to anon, authenticated;
revoke all on function public.set_marketplace_active(boolean) from public, anon;
grant execute on function public.set_marketplace_active(boolean) to authenticated;
