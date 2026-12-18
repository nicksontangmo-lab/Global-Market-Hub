import React from 'react';
import { useEffect, useState } from 'react';
import { api } from '../../services/api';
import SellerTabs from '../../components/layout/SellerTabs';

export default function SellerSales({profile}){
  const [sales,setSales]=useState([]);
  const [message,setMessage]=useState('');
  useEffect(()=>{api('/seller/sales').then(setSales).catch(e=>setMessage(e.message));},[]);
  return <main className="section"><div className="section-heading"><h2>Sales</h2></div><SellerTabs profile={profile}/>{message&&<p className="notice">{message}</p>}<div className="panel">{sales.map(sale=><div className="list-row" key={sale.id}><div><b>{Number(sale.sale_amount).toLocaleString()} {sale.currency}</b><small>{sale.buyer_name||'Buyer'} Â· {new Date(sale.created_at).toLocaleDateString()}</small></div><span className="pill">{sale.status}</span></div>)}{!sales.length&&<p className="muted">No confirmed sales yet.</p>}</div></main>;
}
