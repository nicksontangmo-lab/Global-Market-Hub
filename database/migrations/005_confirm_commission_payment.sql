create or replace function public.confirm_commission_payment(
  p_commission_id uuid,
  p_amount numeric,
  p_method text,
  p_reference text,
  p_notes text,
  p_actor_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  commission_row public.commissions%rowtype;
  payment_row public.commission_payments%rowtype;
begin
  select * into commission_row
  from public.commissions
  where id = p_commission_id and status = 'unpaid'
  for update;
  if not found then raise exception 'Unpaid commission obligation was not found'; end if;
  if round(p_amount,2) <> commission_row.amount then
    raise exception 'Payment amount must equal the commission obligation';
  end if;

  insert into public.commission_payments(commission_id,amount,method,reference,notes,confirmed_by)
  values(p_commission_id,p_amount,p_method,p_reference,p_notes,p_actor_id)
  returning * into payment_row;

  update public.commissions
  set status='paid',paid_at=payment_row.confirmed_at,verified_by=p_actor_id
  where id=p_commission_id;

  return jsonb_build_object('commission_id',p_commission_id,'payment_id',payment_row.id,'status','paid','paid_at',payment_row.confirmed_at);
end;
$$;

revoke all on function public.confirm_commission_payment(uuid,numeric,text,text,text,uuid) from public, anon, authenticated;
grant execute on function public.confirm_commission_payment(uuid,numeric,text,text,text,uuid) to service_role;
