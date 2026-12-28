-- Disable buyer and seller enquiry interfaces while retaining historical rows
-- referenced by recorded sales.
drop function if exists public.submit_marketplace_enquiry(uuid, text, text, text, integer, text);
drop function if exists public.submit_marketplace_order(text, text, text, jsonb, text);
drop function if exists public.seller_get_enquiries();

drop policy if exists "Public create enquiries" on public.enquiries;
drop policy if exists "Permitted staff read enquiries" on public.enquiries;
drop policy if exists "Permitted staff updates enquiries" on public.enquiries;
revoke all on table public.enquiries from anon, authenticated;

create or replace function public.admin_dashboard_summary()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare result jsonb;
begin
  if not public.has_marketplace_permission('reports') then
    raise exception 'Reports permission required' using errcode = '42501';
  end if;

  select jsonb_build_object(
    'sellerCount', (select count(*) from public.profiles where role = 'seller'),
    'pendingSellerCount', (select count(*) from public.profiles where role = 'seller' and seller_status = 'pending'),
    'productCount', (select count(*) from public.products),
    'unpaidCommissionCount', (select count(*) from public.commissions where status = 'unpaid'),
    'salesCount', (select count(*) from public.sales where status = 'confirmed'),
    'salesTotal', coalesce((select sum(sale_amount) from public.sales where status = 'confirmed'), 0)
  ) into result;

  return result;
end;
$$;
revoke all on function public.admin_dashboard_summary() from public;
grant execute on function public.admin_dashboard_summary() to authenticated;

create or replace function public.admin_report_data()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.has_marketplace_permission('reports') then
    raise exception 'Reports permission required' using errcode = '42501';
  end if;

  return jsonb_build_object(
    'sales', coalesce((select jsonb_agg(jsonb_build_object('sale_amount', sale_amount, 'currency', currency, 'status', status, 'created_at', created_at)) from public.sales where status = 'confirmed'), '[]'::jsonb),
    'commissions', coalesce((select jsonb_agg(jsonb_build_object('amount', amount, 'currency', currency, 'status', status, 'due_at', due_at, 'paid_at', paid_at)) from public.commissions), '[]'::jsonb)
  );
end;
$$;
revoke all on function public.admin_report_data() from public;
grant execute on function public.admin_report_data() to authenticated;
