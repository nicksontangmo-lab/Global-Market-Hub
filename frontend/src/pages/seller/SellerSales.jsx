import React from 'react';
import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import SellerTabs from '../../components/layout/SellerTabs';

export default function SellerSales({profile}){
  const [sales,setSales]=useState([]);
  const [message,setMessage]=useState('');
  useEffect(()=>{let current=true;supabase.from('sales').select('*, items:sale_items(*), commission:commissions(*)').eq('seller_id',profile.id).order('created_at',{ascending:false}).then(({data,error})=>{if(!current)return;if(error)setMessage(`Supabase could not load your sales: ${error.message}`);else setSales(data||[]);});return()=>{current=false;};},[profile.id]);
  return <main className="section"><div className="section-heading"><h2>Sales</h2></div><SellerTabs profile={profile}/>{message&&<p className="notice">{message}</p>}<div className="panel">{sales.map(sale=><div className="list-row" key={sale.id}><div><b>{Number(sale.sale_amount).toLocaleString()} {sale.currency}</b><small>{sale.buyer_name||'Buyer'} · {new Date(sale.created_at).toLocaleDateString()}</small></div><span className="pill">{sale.status}</span></div>)}{!sales.length&&<p className="muted">No confirmed sales yet.</p>}</div></main>;
}
