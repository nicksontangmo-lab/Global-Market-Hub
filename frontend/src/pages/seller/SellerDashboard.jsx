import React from 'react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import SellerTabs from '../../components/layout/SellerTabs';

export default function SellerDashboard({profile}){
  const [summary,setSummary]=useState(null);
  const [message,setMessage]=useState('');
  const [marketplaceVisible,setMarketplaceVisible]=useState(true);
  const [visibilityBusy,setVisibilityBusy]=useState(false);
  useEffect(()=>{let current=true;async function load(){try{const [products,sales,commissions,productRows,sellerRow]=await Promise.all([
    supabase.from('products').select('id',{count:'exact',head:true}).eq('seller_id',profile.id),
    supabase.from('sales').select('sale_amount,currency',{count:'exact'}).eq('seller_id',profile.id).eq('status','confirmed'),
    supabase.from('commissions').select('amount,status').eq('seller_id',profile.id),
    supabase.from('products').select('id').eq('seller_id',profile.id),
    supabase.from('sellers').select('marketplace_visible').eq('id',profile.id).maybeSingle()
  ]);for(const result of [products,sales,commissions,productRows,sellerRow])if(result.error)throw result.error;
  const ids=(productRows.data||[]).map(row=>row.id);const enquiries=ids.length?await supabase.from('enquiries').select('id',{count:'exact',head:true}).in('product_id',ids):{count:0,error:null};if(enquiries.error)throw enquiries.error;
  if(current){setSummary({productCount:products.count||0,salesCount:sales.count||0,salesTotal:(sales.data||[]).reduce((sum,row)=>sum+Number(row.sale_amount||0),0),commissions:commissions.data||[],enquiryCount:enquiries.count||0});setMarketplaceVisible(sellerRow.data?.marketplace_visible!==false);}
  }catch(error){if(current)setMessage(`Supabase could not load your seller dashboard: ${error.message}`);}}load();return()=>{current=false;};},[profile.id]);
  async function setVisibility(nextVisible){
    setVisibilityBusy(true);setMessage('');
    try{const{error}=await supabase.rpc('seller_set_marketplace_visibility',{p_visible:nextVisible});if(error)throw error;setMarketplaceVisible(nextVisible);}
    catch(error){setMessage(`Could not update your marketplace visibility: ${error.message}`);}
    finally{setVisibilityBusy(false);}
  }
  return <main className="section">
    <div className="seller-welcome"><div><span className="eyebrow">SELLER CENTRE</span><h1>Your business at a glance</h1><p>Manage your products, follow up on enquiries, and keep your profile up to date.</p></div>{profile?.seller_status==='active'&&<Link className="button" to="/seller/products/new">+ Add a product</Link>}</div>
    <SellerTabs profile={profile}/>
    {profile?.seller_status==='pending'&&<section className="seller-application-status" role="status" aria-live="polite"><span className="eyebrow">APPLICATION STATUS</span><h2>Your account is under review</h2><p>We have received your seller application. Our team is checking your business details, and we will notify you when the review is complete.</p></section>}
    {profile?.seller_status==='active'&&<section className="panel seller-visibility-panel"><div><span className="eyebrow">MARKETPLACE VISIBILITY</span><h2>{marketplaceVisible?'Your shop is visible':'Your shop is hidden'}</h2><p className="muted">{marketplaceVisible?'Buyers can see your active listings. Hide your shop temporarily whenever you need.':'Buyers cannot see your listings. You can make your shop visible again whenever you are ready.'}</p></div><button type="button" className={marketplaceVisible?'outline':'button'} disabled={visibilityBusy} onClick={()=>setVisibility(!marketplaceVisible)}>{visibilityBusy?'Saving…':marketplaceVisible?'Hide my shop':'Activate my shop'}</button></section>}
    {message&&<p className="notice">{message}</p>}
    {summary&&<div className="stats seller-stats"><div className="stat"><small>Products</small><strong>{summary.productCount}</strong></div><div className="stat"><small>Confirmed sales</small><strong>{summary.salesCount}</strong></div><div className="stat"><small>Sales value</small><strong>{Number(summary.salesTotal).toLocaleString()}</strong></div><div className="stat"><small>Commission obligations</small><strong>{summary.commissions.length}</strong></div></div>}
    <div className="panel seller-commission-panel"><div className="seller-panel-heading"><div><span className="eyebrow">FINANCIALS</span><h2>Commission status</h2></div><Link to="/seller/commissions">View history</Link></div>{summary?.commissions.map((commission,index)=><div className="list-row" key={`${commission.status}-${index}`}><div><b>{Number(commission.amount).toLocaleString()}</b><small>Commission balance</small></div><span className="pill">{commission.status}</span></div>)}{summary&&!summary.commissions.length&&<p className="muted">No commissions recorded.</p>}</div>
  </main>;
}
