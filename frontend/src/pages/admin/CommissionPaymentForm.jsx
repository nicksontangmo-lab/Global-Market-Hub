import React from 'react';
import { useState } from 'react';
import { supabase } from '../../lib/supabase';

export default function CommissionPaymentForm({commission,onPaid}){
  const [open,setOpen]=useState(false);
  const [form,setForm]=useState({method:'',reference:'',notes:''});
  const [message,setMessage]=useState('');
  async function submit(event){
    event.preventDefault();
    try{
      const {error}=await supabase.rpc('confirm_commission_payment',{p_commission_id:commission.id,p_amount:Number(commission.amount),p_method:form.method||null,p_reference:form.reference||null,p_notes:form.notes||null,p_actor_id:(await supabase.auth.getUser()).data.user.id});if(error)throw error;
      setMessage('');
      setOpen(false);
      onPaid();
    }catch(error){setMessage(`Supabase could not confirm this payment: ${error.message}`);}
  }
  return <div>{!open?<button className="button small" onClick={()=>setOpen(true)}>Confirm payment</button>:<form className="payment-form" onSubmit={submit}>
    <input required placeholder="Payment method" value={form.method} onChange={event=>setForm({...form,method:event.target.value})}/>
    <input placeholder="Receipt/reference" value={form.reference} onChange={event=>setForm({...form,reference:event.target.value})}/>
    <input placeholder="Notes" value={form.notes} onChange={event=>setForm({...form,notes:event.target.value})}/>
    {message&&<small className="form-error">{message}</small>}
    <button className="button small">Save payment</button><button type="button" className="outline small" onClick={()=>setOpen(false)}>Cancel</button>
  </form>}</div>;
}
