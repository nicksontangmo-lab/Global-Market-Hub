import React from 'react';
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import ProductGallery from '../../components/products/ProductGallery';
import { useCart } from '../../context/CartContext';
import CameroonPhoneInput, { formatCameroonPhone } from '../../components/common/CameroonPhoneInput';
import { usePreferences } from '../../context/PreferencesContext';
import { categoryLabel } from '../../services/categoryLabels';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export default function ProductDetails() {
  const { id }=useParams();
  const { language }=usePreferences();
  const { addItem }=useCart();
  const [product,setProduct]=useState(null);
  const [message,setMessage]=useState('');
  const [cartMessage,setCartMessage]=useState('');
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState(false);
  const [buyer,setBuyer]=useState({buyer_name:'',buyer_phone:'',quantity:'1',message:''});
  useEffect(()=>{
    setLoading(true);
    setProduct(null);
    setMessage('');
    if(!isSupabaseConfigured){
      setProduct(null);
      setMessage('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to the frontend environment.');
      setLoading(false);
      return;
    }
    let current=true;
    supabase.from('products').select('*').eq('id',id).eq('status','active').eq('is_available',true).maybeSingle()
      .then(({data,error})=>{
        if(!current)return;
        if(error){setMessage(`Supabase could not load this product: ${error.message}`);setLoading(false);return;}
        if(!data){setMessage('This product is unavailable or no longer listed.');setLoading(false);return;}
        setProduct(data);setLoading(false);
      }).catch(error=>{if(current){setMessage(`Supabase could not load this product: ${error.message||'Check the products table and its public SELECT policy.'}`);setLoading(false);}});
    return()=>{current=false;};
  },[id]);
  async function enquire(e){
    e.preventDefault();
    setBusy(true);
    try {
      const {error}=await supabase.rpc('submit_marketplace_enquiry',{p_product_id:product.id,p_buyer_name:buyer.buyer_name,p_buyer_email:null,p_buyer_phone:formatCameroonPhone(buyer.buyer_phone),p_quantity:Number(buyer.quantity),p_message:buyer.message});
      if(error)throw error;
      setMessage('Your enquiry was sent successfully.');
      setBuyer({buyer_name:'',buyer_phone:'',quantity:'1',message:''});
    } catch(e){ setMessage(`Supabase could not send your enquiry: ${e.message||'Check the enquiry function and its permissions.'}`); }
    finally{setBusy(false);}
  }
  function addToCart(){
    try{addItem(product);setCartMessage('Added to cart.');}
    catch(error){setCartMessage(error.message);}
  }
  if(loading)return <main className="section"><LoadingSpinner label="Loading product..."/></main>;
  if(!product)return <main className="section"><p className="notice" role="alert">{message}</p></main>;
  return <main className="section product-detail"><div className="panel"><ProductGallery product={product}/><div><small className="eyebrow">{categoryLabel(product.category, language)}</small><h2>{product.name}</h2><b>{Number(product.price).toLocaleString()} {product.currency}</b><p>{product.description}</p><button type="button" className="button" disabled={!product.quantity} onClick={addToCart}>{product.quantity?'Add to cart':'Out of stock'}</button>{cartMessage&&<p className="muted" role="status">{cartMessage}</p>}</div></div>
    <form className="panel auth" aria-label={`Enquiry for ${product.name}`} onSubmit={enquire}><h3><MessageCircle/> Enquire about this product</h3><p className="muted">Product: <b>{product.name}</b></p><input required placeholder="Your name" value={buyer.buyer_name} onChange={e=>setBuyer({...buyer,buyer_name:e.target.value})}/><label className="field-label">Phone / WhatsApp<CameroonPhoneInput required value={buyer.buyer_phone} onChange={buyer_phone=>setBuyer({...buyer,buyer_phone})}/></label><input required type="number" min="1" value={buyer.quantity} onChange={e=>setBuyer({...buyer,quantity:e.target.value})}/><textarea required minLength="5" placeholder="Message" value={buyer.message} onChange={e=>setBuyer({...buyer,message:e.target.value})}/><button className="button" disabled={busy}>{busy?'Sending...':'Send enquiry'}</button>{message&&<p className="notice" role="status">{message}</p>}</form>
  </main>;
}
