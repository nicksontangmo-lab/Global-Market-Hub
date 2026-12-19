-- Keep product category labels in sync when an administrator renames a category.
-- The category and its product references change in one transaction.
create or replace function public.rename_marketplace_category(
  p_category_id uuid,
  p_name text,
  p_slug text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  old_name text;
begin
  if p_name is null or length(btrim(p_name)) < 2 or length(btrim(p_name)) > 80 then
    raise exception 'Category name must contain between 2 and 80 characters';
  end if;
  if p_slug is null or p_slug !~ '^[a-z0-9-]{1,80}$' then
    raise exception 'Category slug must use lowercase letters, numbers, and hyphens';
  end if;

  select name into old_name
  from public.categories
  where id = p_category_id
  for update;
  if not found then raise exception 'Category not found'; end if;

  update public.products
  set category = btrim(p_name), updated_at = now()
  where category = old_name;

  update public.categories
  set name = btrim(p_name), slug = btrim(p_slug)
  where id = p_category_id;
end;
$$;

revoke all on function public.rename_marketplace_category(uuid,text,text) from public, anon, authenticated;
grant execute on function public.rename_marketplace_category(uuid,text,text) to service_role;
