import React from 'react';
import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import SellerTabs from '../../components/layout/SellerTabs';

export default function SellerCommissions({profile}){
  const [commissions,setCommissions]=useState([]);
  const [message,setMessage]=useState('');
  useEffect(()=>{let current=true;supabase.from('commissions').select('*, sale:sales(*), payments:commission_payments(*)').eq('seller_id',profile.id).order('due_at').then(({data,error})=>{if(!current)return;if(error)setMessage(`Supabase could not load your commissions: ${error.message}`);else setCommissions(data||[]);});return()=>{current=false;};},[profile.id]);
  return <main className="section"><div className="section-heading"><h2>Commissions & payment history</h2></div><SellerTabs profile={profile}/>{message&&<p className="notice">{message}</p>}<div className="panel">{commissions.map(c=>{const overdue=c.status==='unpaid'&&new Date(c.due_at)<new Date();return <div className="list-row" key={c.id}><div><b>{Number(c.amount).toLocaleString()} {c.currency}</b><small>Net: {Number(c.seller_net).toLocaleString()} · Deadline: {new Date(c.due_at).toLocaleString()}</small>{(c.payments||[]).map(payment=><small key={payment.id}>Payment confirmed {new Date(payment.confirmed_at).toLocaleString()} · {payment.method||'Method not recorded'} · Ref: {payment.reference||'—'}</small>)}</div><span className="pill">{overdue?'overdue':c.status}</span></div>})}{!commissions.length&&<p className="muted">No commission obligations yet.</p>}</div></main>;
}
