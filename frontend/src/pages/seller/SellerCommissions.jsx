import React from 'react';
import { useEffect, useState } from 'react';
import { api } from '../../services/api';
import SellerTabs from '../../components/layout/SellerTabs';

export default function SellerCommissions({profile}){
  const [commissions,setCommissions]=useState([]);
  const [message,setMessage]=useState('');
  useEffect(()=>{api('/seller/commissions').then(setCommissions).catch(e=>setMessage(e.message));},[]);
  return <main className="section"><div className="section-heading"><h2>Commissions & payment history</h2></div><SellerTabs profile={profile}/>{message&&<p className="notice">{message}</p>}<div className="panel">{commissions.map(c=>{const overdue=c.status==='unpaid'&&new Date(c.due_at)<new Date();return <div className="list-row" key={c.id}><div><b>{Number(c.amount).toLocaleString()} {c.currency}</b><small>Net: {Number(c.seller_net).toLocaleString()} Â· Deadline: {new Date(c.due_at).toLocaleString()}</small>{(c.payments||[]).map(payment=><small key={payment.id}>Payment confirmed {new Date(payment.confirmed_at).toLocaleString()} Â· {payment.method||'Method not recorded'} Â· Ref: {payment.reference||'â€”'}</small>)}</div><span className="pill">{overdue?'overdue':c.status}</span></div>})}{!commissions.length&&<p className="muted">No commission obligations yet.</p>}</div></main>;
}
