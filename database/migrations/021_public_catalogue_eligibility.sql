-- Enforce the same catalogue eligibility rules for direct Supabase reads as
-- the API: only available listings from approved sellers are public.
create or replace function public.is_active_seller(p_seller_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = p_seller_id
      and role = 'seller'
      and seller_status = 'active'
  )
$$;

revoke all on function public.is_active_seller(uuid) from public;
grant execute on function public.is_active_seller(uuid) to anon, authenticated;

drop policy if exists "Public active products" on public.products;
create policy "Public active products" on public.products
  for select
  using (
    (status = 'active' and is_available and public.is_active_seller(seller_id))
    or seller_id = auth.uid()
    or public.is_staff()
  );
