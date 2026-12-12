import React from 'react';
import { useState } from 'react';
import { api } from '../../services/api';

export default function CommissionPaymentForm({commission,onPaid}){
  const [open,setOpen]=useState(false);
  const [form,setForm]=useState({method:'',reference:'',notes:''});
  const [message,setMessage]=useState('');
  async function submit(event){
    event.preventDefault();
    try{
      await api(`/admin/commissions/${commission.id}/paid`,{method:'PATCH',body:JSON.stringify({amount:Number(commission.amount),...form})});
      setMessage('');
      setOpen(false);
      onPaid();
    }catch(error){setMessage(error.message);}
  }
  return <div>{!open?<button className="button small" onClick={()=>setOpen(true)}>Confirm payment</button>:<form className="payment-form" onSubmit={submit}>
    <input required placeholder="Payment method" value={form.method} onChange={event=>setForm({...form,method:event.target.value})}/>
    <input placeholder="Receipt/reference" value={form.reference} onChange={event=>setForm({...form,reference:event.target.value})}/>
    <input placeholder="Notes" value={form.notes} onChange={event=>setForm({...form,notes:event.target.value})}/>
    {message&&<small className="form-error">{message}</small>}
    <button className="button small">Save payment</button><button type="button" className="outline small" onClick={()=>setOpen(false)}>Cancel</button>
  </form>}</div>;
}
