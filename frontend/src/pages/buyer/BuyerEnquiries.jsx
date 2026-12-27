import React from 'react';
import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import CameroonPhoneInput, { formatCameroonPhone } from '../../components/common/CameroonPhoneInput';

export default function BuyerEnquiries(){
  const [form,setForm]=useState({buyer_name:'',buyer_phone:'',quantity:1,message:'',product_id:''});
  const [message,setMessage]=useState('');
  async function submit(event){
    event.preventDefault();
    try{
      const {error}=await supabase.rpc('submit_marketplace_enquiry',{p_product_id:form.product_id||null,p_buyer_name:form.buyer_name,p_buyer_email:null,p_buyer_phone:formatCameroonPhone(form.buyer_phone),p_quantity:Number(form.quantity),p_message:form.message});
      if(error)throw error;
      setMessage('Enquiry sent. An administrator will contact you.');
      setForm({buyer_name:'',buyer_phone:'',quantity:1,message:'',product_id:''});
    }catch(error){setMessage(error.message);}
  }
  return <main className="auth-wrap enquiry-page"><form className="panel auth enquiry-form" onSubmit={submit}><span className="eyebrow">BUYER SUPPORT</span><h2>Send an enquiry</h2><p className="muted">You do not need an account to contact our team.</p><input required minLength="2" maxLength="100" placeholder="Your name" value={form.buyer_name} onChange={e=>setForm({...form,buyer_name:e.target.value})}/><label className="field-label">Phone / WhatsApp<CameroonPhoneInput required value={form.buyer_phone} onChange={buyer_phone=>setForm({...form,buyer_phone})}/></label><label className="field-label">Quantity<input type="number" min="1" required value={form.quantity} onChange={e=>setForm({...form,quantity:e.target.value})}/></label><textarea required minLength="5" maxLength="2000" placeholder="Product reference and message" value={form.message} onChange={e=>setForm({...form,message:e.target.value})}/><button className="button">Send enquiry</button>{message&&<p className="notice" role="status">{message}</p>}</form></main>;
}
