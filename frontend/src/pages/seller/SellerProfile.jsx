import React from 'react';
import { useEffect, useState } from 'react';
import { BadgeCheck, Building2, UserRound } from 'lucide-react';
import { api } from '../../services/api';
import SellerTabs from '../../components/layout/SellerTabs';
import CameroonPhoneInput, { formatCameroonPhone } from '../../components/common/CameroonPhoneInput';

export default function SellerProfile({profile}){
  const canManage=profile?.seller_status==='active';
  const [form,setForm]=useState({full_name:profile?.full_name||'',phone:profile?.phone||'',business_name:'',business_description:'',address:''});
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  useEffect(()=>{api('/seller/profile').then(data=>setForm(previous=>({...previous,...data,phone:data.phone||''}))).catch(error=>setMessage(error.message));},[]);
  async function submit(e){e.preventDefault();if(!canManage)return;setBusy(true);setMessage('');try{await api('/seller/profile',{method:'PATCH',body:JSON.stringify({...form,phone:formatCameroonPhone(form.phone)})});setMessage('Your business profile has been saved.');}catch(e){setMessage(e.message);}finally{setBusy(false);}}
  return <main className="section seller-profile-page"><div className="section-heading"><div><span className="eyebrow">SELLER CENTRE</span><h2>Business profile</h2><p className="muted">Keep your contact and shop details clear for buyers.</p></div><span className="pill"><BadgeCheck size={14}/>{profile?.seller_status||'pending'} seller</span></div><SellerTabs profile={profile}/>
    <div className="seller-profile-summary"><span className="seller-profile-avatar"><Building2 size={23}/></span><div><span className="eyebrow">YOUR STOREFRONT</span><h3>{form.business_name||'Business name'}</h3><p>{form.business_description||'Add a short introduction to help buyers learn about your business.'}</p></div></div>
    <form className="seller-profile-form" onSubmit={submit}>
      <fieldset disabled={!canManage} className="seller-edit-fieldset">
      <section className="panel editor-section"><div className="editor-section-heading"><span className="editor-step"><UserRound size={17}/></span><div><h3>Contact details</h3><p>Choose the name and phone number buyers can use to reach you.</p></div></div><div className="seller-profile-fields"><label>Contact name<input required maxLength="100" placeholder="Your full name" value={form.full_name} onChange={e=>setForm({...form,full_name:e.target.value})}/></label><label>Phone / WhatsApp<CameroonPhoneInput value={form.phone} disabled={!canManage} onChange={phone=>setForm({...form,phone})}/></label></div></section>
      <section className="panel editor-section"><div className="editor-section-heading"><span className="editor-step"><Building2 size={17}/></span><div><h3>Store details</h3><p>These details help buyers recognize your shop and understand what you offer.</p></div></div><label>Business name<input maxLength="140" placeholder="For example, Mboa Home Goods" value={form.business_name} onChange={e=>setForm({...form,business_name:e.target.value})}/></label><label>About your business<textarea maxLength="1000" rows="4" placeholder="What do you sell? What makes your business special?" value={form.business_description} onChange={e=>setForm({...form,business_description:e.target.value})}/><small className="muted profile-field-hint">{(form.business_description||'').length}/1000 characters</small></label><label>Business location<input maxLength="200" placeholder="Town or city, region" value={form.address} onChange={e=>setForm({...form,address:e.target.value})}/><small className="muted profile-field-hint">Share a general location. You do not need to enter a private home address.</small></label></section>
      <div className="editor-actions"><span className="muted">You can update these details whenever they change.</span><button className="button" disabled={busy||!canManage}>{busy?'Saving profileâ€¦':'Save profile'}</button></div>
      </fieldset>{message&&<p className="notice" role="status">{message}</p>}
  </form></main>;
}
