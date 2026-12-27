-- Frontend data access now uses the Supabase Data API directly. These grants
-- pair with row-level policies and small, authenticated RPCs; no service key is
-- sent to the browser.

create or replace function public.has_marketplace_permission(p_permission text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and (
      p.role = 'admin' or (p.role = 'sub_admin' and p.permissions @> array[p_permission])
    )
  )
$$;
revoke all on function public.has_marketplace_permission(text) from public;
grant execute on function public.has_marketplace_permission(text) to authenticated;
grant update (full_name, phone) on public.profiles to authenticated;
grant update (business_name, business_description, address, phone) on public.sellers to authenticated;
grant select on public.profiles, public.sellers to authenticated;

drop policy if exists "Profiles readable by owner or staff" on public.profiles;
create policy "Profiles readable by owner or permitted staff" on public.profiles
  for select to authenticated using (
    id = auth.uid()
    or public.has_marketplace_permission('settings')
    or (role='seller' and (
      public.has_marketplace_permission('sellers') or public.has_marketplace_permission('products')
      or public.has_marketplace_permission('sales') or public.has_marketplace_permission('commissions')
    ))
  );

drop policy if exists "Seller records visible to owner and staff" on public.sellers;
create policy "Seller records visible to owner and permitted staff" on public.sellers
  for select to authenticated using (id=auth.uid() or public.has_marketplace_permission('sellers') or public.has_marketplace_permission('sales'));
drop policy if exists "Active seller updates own business profile" on public.sellers;
create policy "Active seller updates own business profile" on public.sellers
  for update to authenticated using (id=auth.uid() and exists (
    select 1 from public.profiles p where p.id=auth.uid() and p.role='seller' and p.seller_status='active'
  )) with check (id=auth.uid());

drop policy if exists "Public active products" on public.products;
create policy "Public active products" on public.products for select
  using ((status='active' and is_available and public.is_active_seller(seller_id))
    or seller_id=auth.uid() or public.has_marketplace_permission('products'));
drop policy if exists "Seller inserts own product" on public.products;
create policy "Seller inserts own product" on public.products for insert to authenticated
  with check (seller_id=auth.uid() and exists (
    select 1 from public.profiles p where p.id=auth.uid() and p.role='seller' and p.seller_status='active'
  ));
drop policy if exists "Seller updates own product" on public.products;
create policy "Seller updates own product" on public.products for update to authenticated
  using (seller_id=auth.uid() and exists (
    select 1 from public.profiles p where p.id=auth.uid() and p.role='seller' and p.seller_status='active'
  )) with check (seller_id=auth.uid());
drop policy if exists "Staff updates products" on public.products;
create policy "Staff updates products" on public.products for update to authenticated
  using (public.has_marketplace_permission('products')) with check (public.has_marketplace_permission('products'));
grant select on public.categories, public.products to anon, authenticated;
revoke insert, update, delete on public.products from authenticated;
grant update (name, category, description, price, currency, quantity, image_url, images, is_available) on public.products to authenticated;

create or replace function public.seller_submit_product(p_product jsonb)
returns jsonb language plpgsql security definer set search_path=public as $$
declare result public.products%rowtype; category_name text;
begin
  if not exists(select 1 from public.profiles where id=auth.uid() and role='seller' and seller_status='active') then raise exception 'Seller approval is required before publishing products' using errcode='42501'; end if;
  category_name:=btrim(coalesce(p_product->>'category',''));
  if length(btrim(coalesce(p_product->>'name',''))) not between 2 and 140 then raise exception 'Product name must contain between 2 and 140 characters'; end if;
  if not exists(select 1 from public.categories where name=category_name and is_active) then raise exception 'Choose an active marketplace category'; end if;
  if coalesce((p_product->>'price')::numeric,0)<=0 or coalesce((p_product->>'quantity')::integer,-1)<0 then raise exception 'Enter a positive price and non-negative inventory'; end if;
  insert into public.products(seller_id,name,category,description,price,currency,quantity,image_url,images,status,is_available)
  values(auth.uid(),btrim(p_product->>'name'),category_name,coalesce(p_product->>'description',''),(p_product->>'price')::numeric,
    coalesce(nullif(p_product->>'currency',''),'XAF'),(p_product->>'quantity')::integer,nullif(p_product->>'image_url',''),
    coalesce(array(select jsonb_array_elements_text(p_product->'images')),'{}'),'pending',coalesce((p_product->>'is_available')::boolean,true)) returning * into result;
  return to_jsonb(result);
end $$;
revoke all on function public.seller_submit_product(jsonb) from public;
grant execute on function public.seller_submit_product(jsonb) to authenticated;

create or replace function public.admin_set_product_status(p_product_id uuid,p_status text)
returns jsonb language plpgsql security definer set search_path=public as $$
declare result public.products%rowtype; seller_state text;
begin
  if not public.has_marketplace_permission('products') then raise exception 'Product management permission required' using errcode='42501'; end if;
  if p_status not in ('draft','pending','active','hidden','removed') then raise exception 'Invalid product status'; end if;
  if p_status='active' then
    select seller_status into seller_state from public.profiles p join public.products pr on pr.seller_id=p.id where pr.id=p_product_id;
    if seller_state is distinct from 'active' then raise exception 'Approve the seller before publishing this product'; end if;
    if not exists(select 1 from public.products pr join public.commission_agreements ca on ca.seller_id=pr.seller_id and ca.effective_from<=now() and (ca.effective_to is null or ca.effective_to>now()) where pr.id=p_product_id) then
      raise exception 'Create a commission agreement before publishing this seller product';
    end if;
  end if;
  update public.products set status=p_status where id=p_product_id returning * into result;
  if not found then raise exception 'Product not found'; end if;
  return to_jsonb(result);
end $$;
revoke all on function public.admin_set_product_status(uuid,text) from public;
grant execute on function public.admin_set_product_status(uuid,text) to authenticated;

create or replace function public.seller_remove_product(p_product_id uuid)
returns boolean language plpgsql security definer set search_path=public as $$
begin
  if not exists(select 1 from public.profiles where id=auth.uid() and role='seller' and seller_status='active') then raise exception 'An active seller account is required' using errcode='42501'; end if;
  update public.products set status='removed' where id=p_product_id and seller_id=auth.uid();
  if not found then raise exception 'Product not found in your listings'; end if;
  return true;
end $$;
revoke all on function public.seller_remove_product(uuid) from public;
grant execute on function public.seller_remove_product(uuid) to authenticated;

drop policy if exists "Staff reads enquiries" on public.enquiries;
create policy "Staff and listing sellers read enquiries" on public.enquiries for select to authenticated using (
  public.has_marketplace_permission('enquiries')
  or exists (select 1 from public.products p where p.id=enquiries.product_id and p.seller_id=auth.uid())
);
drop policy if exists "Staff updates enquiries" on public.enquiries;
create policy "Permitted staff updates enquiries" on public.enquiries for update to authenticated
  using (public.has_marketplace_permission('enquiries')) with check (public.has_marketplace_permission('enquiries'));
grant select on public.enquiries to authenticated;
grant update (status) on public.enquiries to authenticated;

drop policy if exists "Staff manages sales" on public.sales;
create policy "Permitted staff reads sales" on public.sales for select to authenticated
  using (seller_id=auth.uid() or public.has_marketplace_permission('sales'));
drop policy if exists "Staff manages sale items" on public.sale_items;
create policy "Permitted staff reads sale items" on public.sale_items for select to authenticated
  using (exists (select 1 from public.sales s where s.id=sale_items.sale_id and
    (s.seller_id=auth.uid() or public.has_marketplace_permission('sales'))));
drop policy if exists "Staff manages commission agreements" on public.commission_agreements;
create policy "Seller and permitted staff read agreements" on public.commission_agreements for select to authenticated
  using (seller_id=auth.uid() or public.has_marketplace_permission('commissions') or public.has_marketplace_permission('sales'));
drop policy if exists "Seller sees own agreements" on public.commission_agreements;
drop policy if exists "Seller sees own commissions" on public.commissions;
create policy "Seller and permitted staff read commissions" on public.commissions for select to authenticated
  using (seller_id=auth.uid() or public.has_marketplace_permission('commissions'));
drop policy if exists "Staff manages commission payments" on public.commission_payments;
create policy "Seller and permitted staff read commission payments" on public.commission_payments for select to authenticated
  using (exists (select 1 from public.commissions c where c.id=commission_payments.commission_id and
    (c.seller_id=auth.uid() or public.has_marketplace_permission('commissions'))));
grant select on public.sales, public.sale_items, public.commission_agreements, public.commissions, public.commission_payments to authenticated;
grant insert on public.commission_agreements to authenticated;
drop policy if exists "Permitted staff create agreements" on public.commission_agreements;
create policy "Permitted staff create agreements" on public.commission_agreements for insert to authenticated
  with check (public.has_marketplace_permission('commissions') and created_by=auth.uid());

drop policy if exists "Owner notifications" on public.notifications;
create policy "Owners read notifications" on public.notifications for select to authenticated using (user_id=auth.uid());
create policy "Owners update notifications" on public.notifications for update to authenticated using (user_id=auth.uid()) with check (user_id=auth.uid());
grant select on public.notifications to authenticated;
grant update (is_read) on public.notifications to authenticated;

drop policy if exists "Primary admin reads activity logs" on public.activity_logs;
create policy "Primary admin reads activity logs" on public.activity_logs for select to authenticated
  using (public.has_marketplace_permission('settings'));
grant select on public.activity_logs to authenticated;

drop policy if exists "Admin settings read" on public.platform_settings;
create policy "Admin settings read" on public.platform_settings for select to authenticated
  using (public.has_marketplace_permission('settings'));
create policy "Admin settings write" on public.platform_settings for all to authenticated
  using (public.has_marketplace_permission('settings')) with check (public.has_marketplace_permission('settings'));
grant select, insert, update on public.platform_settings to authenticated;

create or replace function public.submit_marketplace_enquiry(
  p_product_id uuid, p_buyer_name text, p_buyer_email text, p_buyer_phone text, p_quantity integer, p_message text
) returns jsonb language plpgsql security definer set search_path=public as $$
declare result public.enquiries%rowtype;
begin
  if length(btrim(coalesce(p_buyer_name,''))) not between 2 and 100 then raise exception 'Enter a name between 2 and 100 characters'; end if;
  if coalesce(p_buyer_phone,'') !~ '^\+[1-9][0-9]{6,14}$' then raise exception 'Enter a valid phone number with country code'; end if;
  if coalesce(p_quantity,0)<1 or length(btrim(coalesce(p_message,''))) not between 5 and 2000 then raise exception 'Enter a positive quantity and a message between 5 and 2000 characters'; end if;
  if p_product_id is not null and not exists(select 1 from public.products p where p.id=p_product_id and p.status='active' and p.is_available and public.is_active_seller(p.seller_id)) then
    raise exception 'This product is no longer available';
  end if;
  insert into public.enquiries(product_id,buyer_name,buyer_email,buyer_phone,quantity,message)
  values(p_product_id,btrim(p_buyer_name),nullif(btrim(coalesce(p_buyer_email,'')),''),p_buyer_phone,p_quantity,btrim(p_message)) returning * into result;
  return to_jsonb(result);
end $$;
revoke all on function public.submit_marketplace_enquiry(uuid,text,text,text,integer,text) from public;
grant execute on function public.submit_marketplace_enquiry(uuid,text,text,text,integer,text) to anon, authenticated;

create or replace function public.submit_marketplace_order(p_buyer_name text,p_buyer_phone text,p_message text,p_items jsonb,p_buyer_email text default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare item jsonb; product_row public.products%rowtype; order_id text := gen_random_uuid()::text; result_rows jsonb := '[]'::jsonb;
begin
  if length(btrim(coalesce(p_buyer_name,''))) not between 2 and 100 then raise exception 'Enter a name between 2 and 100 characters'; end if;
  if coalesce(p_buyer_phone,'') !~ '^\+[1-9][0-9]{6,14}$' then raise exception 'Enter a valid phone number with country code'; end if;
  if p_items is null or jsonb_typeof(p_items)<>'array' or jsonb_array_length(p_items) not between 1 and 20 then raise exception 'Add between 1 and 20 products'; end if;
  if (select count(distinct value->>'product_id') from jsonb_array_elements(p_items))<>jsonb_array_length(p_items) then raise exception 'A product may only appear once in the cart'; end if;
  for item in select value from jsonb_array_elements(p_items) loop
    select * into product_row from public.products p where p.id=(item->>'product_id')::uuid and p.status='active' and p.is_available and public.is_active_seller(p.seller_id) for share;
    if not found then raise exception 'One or more products are no longer available'; end if;
    if coalesce((item->>'quantity')::integer,0)<1 or (item->>'quantity')::integer>product_row.quantity then raise exception 'Insufficient available stock for %',product_row.name; end if;
    insert into public.enquiries(product_id,buyer_name,buyer_email,buyer_phone,quantity,message)
    values(product_row.id,btrim(p_buyer_name),nullif(btrim(coalesce(p_buyer_email,'')),''),p_buyer_phone,(item->>'quantity')::integer,
      'Order '||order_id||': '||product_row.name||' (Product ID: '||product_row.id||') x'||(item->>'quantity')||'. '||coalesce(nullif(btrim(p_message),''),'Please confirm availability and delivery details for this product.'));
    result_rows := result_rows || jsonb_build_array(jsonb_build_object('product_id',product_row.id,'quantity',(item->>'quantity')::integer));
  end loop;
  return jsonb_build_object('order_reference',order_id,'items',result_rows);
end $$;
revoke all on function public.submit_marketplace_order(text,text,text,jsonb,text) from public;
grant execute on function public.submit_marketplace_order(text,text,text,jsonb,text) to anon, authenticated;

create or replace function public.admin_set_seller_status(p_user_id uuid,p_status text,p_remove boolean default false)
returns jsonb language plpgsql security definer set search_path=public as $$
declare updated_profile public.profiles%rowtype;
begin
  if not public.has_marketplace_permission('sellers') then raise exception 'Seller management permission required' using errcode='42501'; end if;
  if p_status not in ('pending','active','suspended','rejected') then raise exception 'Invalid seller status'; end if;
  update public.profiles set seller_status=case when p_remove then 'rejected' else p_status end,
    role=case when p_remove then 'buyer' else role end, permissions=case when p_remove then '{}'::text[] else permissions end
    where id=p_user_id and role='seller' returning * into updated_profile;
  if not found then raise exception 'Seller account not found'; end if;
  update public.sellers set approval_status=case when p_remove then 'rejected' when p_status='active' then 'approved' else p_status end,
    approved_by=auth.uid(),approved_at=now() where id=p_user_id;
  if p_remove or p_status in ('suspended','rejected') then update public.products set status=case when p_remove then 'removed' else 'hidden' end where seller_id=p_user_id and (p_remove or status='active'); end if;
  return to_jsonb(updated_profile);
end $$;
revoke all on function public.admin_set_seller_status(uuid,text,boolean) from public;
grant execute on function public.admin_set_seller_status(uuid,text,boolean) to authenticated;

create or replace function public.admin_manage_sub_admin(p_action text,p_user_id uuid default null,p_email text default null,p_permissions text[] default '{}',p_label text default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare target_id uuid; result public.profiles%rowtype;
begin
  if not exists(select 1 from public.profiles where id=auth.uid() and role='admin') then raise exception 'Main administrator access required' using errcode='42501'; end if;
  if p_action='list' then return coalesce((select jsonb_agg(to_jsonb(p) order by p.created_at desc) from public.profiles p where p.role='sub_admin'),'[]'::jsonb); end if;
  if p_action='revoke' then
    update public.profiles set role='buyer',permissions='{}',sub_admin_label=null where id=p_user_id and role='sub_admin' returning * into result;
    if not found then raise exception 'Sub-administrator not found'; end if;
    delete from public.admin_permissions where user_id=p_user_id;
    return to_jsonb(result);
  end if;
  if p_action<>'save' then raise exception 'Unsupported action'; end if;
  if exists(select 1 from unnest(coalesce(p_permissions,'{}'::text[])) x where x not in ('sellers','products','enquiries','sales','commissions','reports')) then raise exception 'Invalid permission'; end if;
  select id into target_id from public.profiles where (p_user_id is not null and id=p_user_id) or (p_user_id is null and lower(email)=lower(p_email)) limit 1;
  if target_id is null then raise exception 'No registered account was found'; end if;
  if exists(select 1 from public.profiles where id=target_id and role in ('admin','seller')) then raise exception 'Admin and seller accounts cannot be changed into sub-administrators'; end if;
  update public.profiles set role='sub_admin',permissions=coalesce(p_permissions,'{}'),sub_admin_label=nullif(btrim(coalesce(p_label,'')),'') where id=target_id returning * into result;
  delete from public.admin_permissions where user_id=target_id;
  insert into public.admin_permissions(user_id,permission,granted_by) select target_id,x,auth.uid() from unnest(coalesce(p_permissions,'{}'::text[])) x;
  return to_jsonb(result);
end $$;
revoke all on function public.admin_manage_sub_admin(text,uuid,text,text[],text) from public;
grant execute on function public.admin_manage_sub_admin(text,uuid,text,text[],text) to authenticated;

-- Convert privileged server-only RPCs to authenticated, permission-checked RPCs.
create or replace function public.record_marketplace_sale(
  p_seller_id uuid,p_enquiry_id uuid,p_buyer_name text,p_buyer_email text,p_currency text,p_items jsonb,p_actor_id uuid
) returns jsonb language plpgsql security definer set search_path=public as $$
declare item jsonb; product_row public.products%rowtype; agreement_row public.commission_agreements%rowtype;
  sale_id uuid; sale_total numeric(14,2):=0; commission_amount numeric(14,2); due_date timestamptz; quantity_value integer;
  seller_status_value text; enquiry_row public.enquiries%rowtype;
begin
  if auth.uid() is null or p_actor_id<>auth.uid() or not public.has_marketplace_permission('sales') then raise exception 'Sales management permission required' using errcode='42501'; end if;
  if jsonb_typeof(p_items)<>'array' or jsonb_array_length(p_items)=0 then raise exception 'At least one sale item is required'; end if;
  if (select count(distinct value->>'product_id') from jsonb_array_elements(p_items))<>jsonb_array_length(p_items) then raise exception 'A product may only appear once in a sale'; end if;
  select seller_status into seller_status_value from public.profiles where id=p_seller_id and role='seller';
  if seller_status_value is distinct from 'active' then raise exception 'Seller account is not active'; end if;
  if p_enquiry_id is not null then
    select * into enquiry_row from public.enquiries where id=p_enquiry_id for update;
    if not found or enquiry_row.status in ('confirmed','closed','rejected') then raise exception 'Enquiry is not eligible to convert into a sale'; end if;
    if enquiry_row.product_id is not null and not exists(select 1 from jsonb_array_elements(p_items) value where value->>'product_id'=enquiry_row.product_id::text) then raise exception 'Recorded sale must include the enquired product'; end if;
  end if;
  select * into agreement_row from public.commission_agreements where seller_id=p_seller_id and effective_from<=now() and (effective_to is null or effective_to>now()) order by effective_from desc limit 1;
  if not found then raise exception 'A valid commission agreement is required before recording a sale'; end if;
  for item in select value from jsonb_array_elements(p_items) loop
    quantity_value:=(item->>'quantity')::integer;
    if quantity_value<=0 then raise exception 'Sale quantities must be positive'; end if;
    select * into product_row from public.products where id=(item->>'product_id')::uuid and seller_id=p_seller_id and status='active' and is_available for update;
    if not found then raise exception 'Product is unavailable or does not belong to this seller'; end if;
    if product_row.quantity<quantity_value then raise exception 'Insufficient inventory for product %',product_row.name; end if;
    if product_row.currency<>p_currency then raise exception 'Sale currency must match product currency'; end if;
    sale_total:=sale_total+product_row.price*quantity_value;
  end loop;
  commission_amount:=case when agreement_row.commission_type='percentage' then round(sale_total*agreement_row.rate/100,2) else round(agreement_row.rate,2) end;
  if commission_amount>sale_total then raise exception 'Commission cannot exceed sale total'; end if;
  insert into public.sales(seller_id,enquiry_id,buyer_name,buyer_email,currency,sale_amount,status,recorded_by)
    values(p_seller_id,p_enquiry_id,p_buyer_name,p_buyer_email,p_currency,sale_total,'confirmed',auth.uid()) returning id,confirmed_at+interval '48 hours' into sale_id,due_date;
  for item in select value from jsonb_array_elements(p_items) loop
    quantity_value:=(item->>'quantity')::integer;
    select * into product_row from public.products where id=(item->>'product_id')::uuid for update;
    insert into public.sale_items(sale_id,product_id,quantity,unit_price,line_total) values(sale_id,product_row.id,quantity_value,product_row.price,product_row.price*quantity_value);
    update public.products set quantity=quantity-quantity_value where id=product_row.id;
  end loop;
  insert into public.commissions(sale_id,seller_id,commission_type,commission_rate,amount,seller_net,currency,status,due_at)
    values(sale_id,p_seller_id,agreement_row.commission_type,agreement_row.rate,commission_amount,sale_total-commission_amount,p_currency,'unpaid',due_date);
  if p_enquiry_id is not null then update public.enquiries set status='confirmed' where id=p_enquiry_id; end if;
  return jsonb_build_object('sale_id',sale_id,'sale_amount',sale_total,'commission_amount',commission_amount,'seller_net',sale_total-commission_amount,'due_at',due_date);
end $$;
revoke all on function public.record_marketplace_sale(uuid,uuid,text,text,text,jsonb,uuid) from public,anon,authenticated;
grant execute on function public.record_marketplace_sale(uuid,uuid,text,text,text,jsonb,uuid) to authenticated;

create or replace function public.confirm_commission_payment(p_commission_id uuid,p_amount numeric,p_method text,p_reference text,p_notes text,p_actor_id uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare commission_row public.commissions%rowtype; payment_row public.commission_payments%rowtype;
begin
  if auth.uid() is null or p_actor_id<>auth.uid() or not public.has_marketplace_permission('commissions') then raise exception 'Commission management permission required' using errcode='42501'; end if;
  select * into commission_row from public.commissions where id=p_commission_id and status='unpaid' for update;
  if not found then raise exception 'Unpaid commission obligation was not found'; end if;
  if round(p_amount,2)<>commission_row.amount then raise exception 'Payment amount must equal the commission obligation'; end if;
  insert into public.commission_payments(commission_id,amount,method,reference,notes,confirmed_by) values(p_commission_id,p_amount,p_method,p_reference,p_notes,auth.uid()) returning * into payment_row;
  update public.commissions set status='paid',paid_at=payment_row.confirmed_at,verified_by=auth.uid() where id=p_commission_id;
  return jsonb_build_object('commission_id',p_commission_id,'payment_id',payment_row.id,'status','paid','paid_at',payment_row.confirmed_at);
end $$;
revoke all on function public.confirm_commission_payment(uuid,numeric,text,text,text,uuid) from public,anon,authenticated;
grant execute on function public.confirm_commission_payment(uuid,numeric,text,text,text,uuid) to authenticated;

create or replace function public.admin_dashboard_summary()
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare result jsonb; is_admin boolean;
begin
  if not public.has_marketplace_permission('reports') then raise exception 'Reports permission required' using errcode='42501'; end if;
  select role='admin' into is_admin from public.profiles where id=auth.uid();
  select jsonb_build_object(
    'sellerCount',(select count(*) from public.profiles where role='seller'),
    'pendingSellerCount',(select count(*) from public.profiles where role='seller' and seller_status='pending'),
    'productCount',(select count(*) from public.products),
    'unpaidCommissionCount',(select count(*) from public.commissions where status='unpaid'),
    'newEnquiryCount',(select count(*) from public.enquiries where status='new'),
    'salesCount',(select count(*) from public.sales where status='confirmed'),
    'salesTotal',coalesce((select sum(sale_amount) from public.sales where status='confirmed'),0),
    'recentOrders',case when coalesce(is_admin,false) then coalesce((
      select jsonb_agg(to_jsonb(e) || jsonb_build_object('product',case when p.id is null then null else jsonb_build_object('name',p.name) end) order by e.created_at desc)
      from (select * from public.enquiries order by created_at desc limit 8) e left join public.products p on p.id=e.product_id
    ),'[]'::jsonb) else '[]'::jsonb end,
    'visits',jsonb_build_object('total',coalesce((select sum(visit_count) from public.site_visit_daily),0),'today',coalesce((select visit_count from public.site_visit_daily where visit_date=timezone('utc',now())::date),0),'month',coalesce((select sum(visit_count) from public.site_visit_daily where visit_date>=date_trunc('month',timezone('utc',now()))::date),0),'daily','[]'::jsonb,'popularPages','[]'::jsonb)
  ) into result;
  return result;
end $$;
revoke all on function public.admin_dashboard_summary() from public;
grant execute on function public.admin_dashboard_summary() to authenticated;

create or replace function public.admin_report_data()
returns jsonb language plpgsql stable security definer set search_path=public as $$
begin
  if not public.has_marketplace_permission('reports') then raise exception 'Reports permission required' using errcode='42501'; end if;
  return jsonb_build_object(
    'sales',coalesce((select jsonb_agg(jsonb_build_object('sale_amount',sale_amount,'currency',currency,'status',status,'created_at',created_at)) from public.sales where status='confirmed'),'[]'::jsonb),
    'commissions',coalesce((select jsonb_agg(jsonb_build_object('amount',amount,'currency',currency,'status',status,'due_at',due_at,'paid_at',paid_at)) from public.commissions),'[]'::jsonb),
    'enquiries',coalesce((select jsonb_agg(jsonb_build_object('status',status,'created_at',created_at)) from public.enquiries),'[]'::jsonb)
  );
end $$;
revoke all on function public.admin_report_data() from public;
grant execute on function public.admin_report_data() to authenticated;
