-- Stop exposing buyer contact details to sellers and remove visit analytics.
drop policy if exists "Staff and listing sellers read enquiries" on public.enquiries;
drop policy if exists "Staff reads enquiries" on public.enquiries;
drop policy if exists "Staff manage enquiries" on public.enquiries;
create policy "Permitted staff read enquiries" on public.enquiries
  for select to authenticated using (public.has_marketplace_permission('enquiries'));

create or replace function public.seller_get_enquiries()
returns table (
  id uuid,
  product_id uuid,
  product_name text,
  quantity integer,
  message text,
  status text,
  created_at timestamptz
)
language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'seller' and p.seller_status = 'active'
  ) then
    raise exception 'An active seller account is required' using errcode = '42501';
  end if;

  return query
    select e.id, e.product_id, p.name, e.quantity, e.message, e.status, e.created_at
    from public.enquiries e
    join public.products p on p.id = e.product_id
    where p.seller_id = auth.uid()
    order by e.created_at desc;
end;
$$;
revoke all on function public.seller_get_enquiries() from public, anon;
grant execute on function public.seller_get_enquiries() to authenticated;

create or replace function public.admin_dashboard_summary()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare result jsonb; is_admin boolean;
begin
  if not public.has_marketplace_permission('reports') then
    raise exception 'Reports permission required' using errcode = '42501';
  end if;
  select role = 'admin' into is_admin from public.profiles where id = auth.uid();
  select jsonb_build_object(
    'sellerCount', (select count(*) from public.profiles where role = 'seller'),
    'pendingSellerCount', (select count(*) from public.profiles where role = 'seller' and seller_status = 'pending'),
    'productCount', (select count(*) from public.products),
    'unpaidCommissionCount', (select count(*) from public.commissions where status = 'unpaid'),
    'newEnquiryCount', (select count(*) from public.enquiries where status = 'new'),
    'salesCount', (select count(*) from public.sales where status = 'confirmed'),
    'salesTotal', coalesce((select sum(sale_amount) from public.sales where status = 'confirmed'), 0),
    'recentOrders', case when coalesce(is_admin, false) then coalesce((
      select jsonb_agg(to_jsonb(e) || jsonb_build_object(
        'product', case when p.id is null then null else jsonb_build_object('name', p.name) end
      ) order by e.created_at desc)
      from (select * from public.enquiries order by created_at desc limit 8) e
      left join public.products p on p.id = e.product_id
    ), '[]'::jsonb) else '[]'::jsonb end
  ) into result;
  return result;
end;
$$;
revoke all on function public.admin_dashboard_summary() from public;
grant execute on function public.admin_dashboard_summary() to authenticated;

drop function if exists public.record_public_site_visit(text);
drop table if exists public.site_page_daily;
drop table if exists public.site_visit_daily;
