import React from 'react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api';
import SellerTabs from '../../components/layout/SellerTabs';

export default function SellerDashboard({profile}){
  const [summary,setSummary]=useState(null);
  const [message,setMessage]=useState('');
  useEffect(()=>{api('/seller/dashboard').then(setSummary).catch(error=>setMessage(error.message));},[]);
  return <main className="section">
    <div className="seller-welcome"><div><span className="eyebrow">SELLER CENTRE</span><h1>Your business at a glance</h1><p>Manage your products, follow up on enquiries, and keep your profile up to date.</p></div>{profile?.seller_status==='active'&&<Link className="button" to="/seller/products/new">+ Add a product</Link>}</div>
    <SellerTabs profile={profile}/>
    {message&&<p className="notice">{message}</p>}
    {summary&&<div className="stats seller-stats"><div className="stat"><small>Products</small><strong>{summary.productCount}</strong></div><div className="stat"><small>Confirmed sales</small><strong>{summary.salesCount}</strong></div><div className="stat"><small>Sales value</small><strong>{Number(summary.salesTotal).toLocaleString()}</strong></div><div className="stat"><small>Commission obligations</small><strong>{summary.commissions.length}</strong></div></div>}
    <div className="panel seller-commission-panel"><div className="seller-panel-heading"><div><span className="eyebrow">FINANCIALS</span><h2>Commission status</h2></div><Link to="/seller/commissions">View history</Link></div>{summary?.commissions.map((commission,index)=><div className="list-row" key={`${commission.status}-${index}`}><div><b>{Number(commission.amount).toLocaleString()}</b><small>Commission balance</small></div><span className="pill">{commission.status}</span></div>)}{summary&&!summary.commissions.length&&<p className="muted">No commissions recorded.</p>}</div>
  </main>;
}
