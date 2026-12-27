import React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, MessageSquareText, Phone, Package } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import AdminTabs from '../../components/layout/AdminTabs';

export default function AdminEnquiries({profile}){
  const [enquiries,setEnquiries]=useState([]);
  const [message,setMessage]=useState('');
  const [query,setQuery]=useState('');
  const [filter,setFilter]=useState('all');
  const navigate=useNavigate();
  async function load(){try{const {data,error}=await supabase.from('enquiries').select('*, product:products(name)').order('created_at',{ascending:false});if(error)throw error;setEnquiries(data||[]);setMessage('');}catch(error){setMessage(`Supabase could not load enquiries: ${error.message}`);}}
  useEffect(()=>{load();},[]);
  async function status(id,value){try{const {error}=await supabase.from('enquiries').update({status:value}).eq('id',id);if(error)throw error;await load();}catch(error){setMessage(`Supabase could not update the enquiry: ${error.message}`);}}
  const visible=useMemo(()=>enquiries.filter(item=>(filter==='all'||item.status===filter)&&`${item.buyer_name||''} ${item.buyer_email||''} ${item.buyer_phone||''} ${item.product?.name||''} ${item.message||''}`.toLowerCase().includes(query.toLowerCase())),[enquiries,filter,query]);
  const counts={new:enquiries.filter(e=>e.status==='new').length,contacted:enquiries.filter(e=>e.status==='contacted').length,confirmed:enquiries.filter(e=>e.status==='confirmed').length};
  return <main className="section admin-enquiries-page"><div className="section-heading"><div><span className="eyebrow">CUSTOMER SERVICE</span><h2>Buyer enquiries</h2><p className="muted">Review messages, follow up with buyers, and record confirmed sales.</p></div><Link className="outline small" to="/admin">Back to dashboard</Link></div><AdminTabs profile={profile}/>{message&&<p className="notice" role="alert">{message}</p>}
    <div className="stats admin-enquiry-stats">{[['All enquiries',enquiries.length],['New',counts.new],['Contacted',counts.contacted],['Confirmed',counts.confirmed]].map(([name,count])=><article className="stat-card" key={name}><span>{name}</span><strong>{count}</strong></article>)}</div>
    <section className="panel admin-enquiry-panel"><div className="admin-records-heading"><div><h3><MessageSquareText size={18}/> Enquiry queue</h3><span className="muted">{visible.length} matching requests</span></div><div className="admin-seller-tools"><label className="admin-search"><Search size={16}/><input placeholder="Search buyer or product" aria-label="Search enquiries" value={query} onChange={e=>setQuery(e.target.value)}/></label><select aria-label="Filter enquiries" value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All statuses</option>{['new','contacted','confirmed','closed','rejected'].map(s=><option key={s} value={s}>{s}</option>)}</select></div></div>
      {visible.map(enquiry=><article className="admin-enquiry-card" key={enquiry.id}><div className="admin-enquiry-card-top"><div><b>{enquiry.buyer_name||'Buyer'}</b><small>{enquiry.created_at?new Date(enquiry.created_at).toLocaleString():'Request received'}</small></div><span className={`pill status-${enquiry.status}`}>{enquiry.status}</span></div><div className="admin-enquiry-contact"><span><Package size={15}/>{enquiry.product?.name||'General enquiry'} · Qty {enquiry.quantity}</span>{enquiry.buyer_phone&&<a href={`https://wa.me/${String(enquiry.buyer_phone).replace(/\D/g,'')}`} target="_blank" rel="noopener noreferrer" aria-label={`Chat with ${enquiry.buyer_name||'buyer'} on WhatsApp`}><Phone size={14}/>{enquiry.buyer_phone} · WhatsApp</a>}<span>{enquiry.buyer_email||'No email provided'}</span></div><p className="admin-enquiry-message">{enquiry.message||'No message provided.'}</p><div className="admin-enquiry-actions"><label>Update status<select value={enquiry.status} onChange={event=>status(enquiry.id,event.target.value)}>{['new','contacted','confirmed','closed','rejected'].map(s=><option key={s} value={s}>{s}</option>)}</select></label>{enquiry.status!=='confirmed'&&<button className="button small" onClick={()=>navigate(`/admin/sales/new?enquiry_id=${enquiry.id}`)}>Record sale</button>}</div></article>)}
      {!visible.length&&<div className="seller-empty-list"><span><Search size={20}/></span><b>No enquiries match this view</b><p className="muted">Change the status filter or search words.</p></div>}
    </section></main>;
}
