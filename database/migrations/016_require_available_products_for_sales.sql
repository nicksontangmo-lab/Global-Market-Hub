-- Require products to remain active and available when recording a sale.
create or replace function public.record_marketplace_sale(
  p_seller_id uuid,
  p_enquiry_id uuid,
  p_buyer_name text,
  p_buyer_email text,
  p_currency text,
  p_items jsonb,
  p_actor_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  item jsonb;
  product_row public.products%rowtype;
  agreement_row public.commission_agreements%rowtype;
  sale_id uuid;
  sale_total numeric(14,2) := 0;
  commission_amount numeric(14,2);
  due_date timestamptz;
  quantity_value integer;
  seller_status_value text;
  enquiry_row public.enquiries%rowtype;
begin
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'At least one sale item is required';
  end if;
  if (select count(distinct value->>'product_id') from jsonb_array_elements(p_items))
      <> jsonb_array_length(p_items) then
    raise exception 'A product may only appear once in a sale';
  end if;
  select seller_status into seller_status_value
  from public.profiles
  where id = p_seller_id and role = 'seller';
  if seller_status_value is distinct from 'active' then
    raise exception 'Seller account is not active';
  end if;
  if p_enquiry_id is not null then
    select * into enquiry_row from public.enquiries where id=p_enquiry_id for update;
    if not found or enquiry_row.status in ('confirmed','closed','rejected') then
      raise exception 'Enquiry is not eligible to convert into a sale';
    end if;
    if enquiry_row.product_id is not null and not exists (
      select 1 from jsonb_array_elements(p_items) item
      where item->>'product_id' = enquiry_row.product_id::text
    ) then
      raise exception 'Recorded sale must include the enquired product';
    end if;
  end if;

  select * into agreement_row
  from public.commission_agreements
  where seller_id = p_seller_id
    and effective_from <= now()
    and (effective_to is null or effective_to > now())
  order by effective_from desc
  limit 1;
  if not found then
    raise exception 'A valid commission agreement is required before recording a sale';
  end if;

  for item in select value from jsonb_array_elements(p_items) loop
    quantity_value := (item->>'quantity')::integer;
    if quantity_value <= 0 then raise exception 'Sale quantities must be positive'; end if;
    select * into product_row from public.products
    where id = (item->>'product_id')::uuid and seller_id = p_seller_id
      and status = 'active' and is_available is true
    for update;
    if not found then raise exception 'Product is unavailable or does not belong to this seller'; end if;
    if product_row.quantity < quantity_value then raise exception 'Insufficient inventory for product %', product_row.name; end if;
    if product_row.currency <> p_currency then raise exception 'Sale currency must match product currency'; end if;
    sale_total := sale_total + product_row.price * quantity_value;
  end loop;

  commission_amount := case
    when agreement_row.commission_type = 'percentage'
      then round(sale_total * agreement_row.rate / 100, 2)
    else round(agreement_row.rate, 2)
  end;
  if commission_amount > sale_total then raise exception 'Commission cannot exceed sale total'; end if;

  insert into public.sales(seller_id,enquiry_id,buyer_name,buyer_email,currency,sale_amount,status,recorded_by)
  values(p_seller_id,p_enquiry_id,p_buyer_name,p_buyer_email,p_currency,sale_total,'confirmed',p_actor_id)
  returning id, confirmed_at + interval '48 hours' into sale_id, due_date;

  for item in select value from jsonb_array_elements(p_items) loop
    quantity_value := (item->>'quantity')::integer;
    select * into product_row from public.products
    where id = (item->>'product_id')::uuid and seller_id = p_seller_id and status = 'active' and is_available is true
    for update;
    insert into public.sale_items(sale_id,product_id,quantity,unit_price,line_total)
    values(sale_id,product_row.id,quantity_value,product_row.price,product_row.price*quantity_value);
    update public.products set quantity = quantity - quantity_value where id = product_row.id;
  end loop;

  insert into public.commissions(sale_id,seller_id,commission_type,commission_rate,amount,seller_net,currency,status,due_at)
  values(sale_id,p_seller_id,agreement_row.commission_type,agreement_row.rate,commission_amount,
    sale_total-commission_amount,p_currency,'unpaid',due_date);

  if p_enquiry_id is not null then
    update public.enquiries set status='confirmed' where id=p_enquiry_id;
  end if;

  return jsonb_build_object(
    'sale_id',sale_id,
    'sale_amount',sale_total,
    'commission_amount',commission_amount,
    'seller_net',sale_total-commission_amount,
    'due_at',due_date
  );
end;
$$;

revoke all on function public.record_marketplace_sale(uuid,uuid,text,text,text,jsonb,uuid) from public, anon, authenticated;
grant execute on function public.record_marketplace_sale(uuid,uuid,text,text,text,jsonb,uuid) to service_role;
