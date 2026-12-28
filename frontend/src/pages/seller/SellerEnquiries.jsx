import React, { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import SellerTabs from '../../components/layout/SellerTabs';

export default function SellerEnquiries({profile}) {
  const [enquiries, setEnquiries] = useState([]);
  const [message, setMessage] = useState('');
  useEffect(() => {let current=true;async function load(){try{const {data,error}=await supabase.rpc('seller_get_enquiries');if(error)throw error;if(current)setEnquiries(data||[]);}catch(error){if(current)setMessage(`Supabase could not load your enquiries: ${error.message}`);}}load();return()=>{current=false;};}, [profile.id]);
  return <main className="section">
    <div className="section-heading"><div><span className="eyebrow">SELLER CENTRE</span><h2>Order inbox</h2><p className="muted">Requests for your products only. Buyer contact details are handled by the admin team.</p></div></div>
    <SellerTabs profile={profile}/>{message && <p className="notice">{message}</p>}
    <section className="panel seller-order-inbox">
      {enquiries.map(enquiry => <article className="seller-order-card" key={enquiry.id}>
        <div className="seller-order-top"><div><span className="eyebrow">{enquiry.product_name || 'Product request'}</span><h3>Buyer request</h3><small>Quantity: {enquiry.quantity} · {new Date(enquiry.created_at).toLocaleString()}</small></div><span className={`pill status-${enquiry.status}`}>{enquiry.status}</span></div>
        <p className="seller-order-message">{enquiry.message}</p><p className="muted seller-order-private">Buyer phone and email are private. Contact the admin team to coordinate with the buyer.</p>
      </article>)}
      {!enquiries.length && !message && <p className="muted">No order requests for your products yet.</p>}
    </section>
  </main>;
}
