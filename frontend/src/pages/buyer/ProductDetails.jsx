import React from 'react';
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import { api, isSupabaseConfigured, supabase } from '../../services/api';
import ProductGallery from '../../components/products/ProductGallery';
import { useCart } from '../../context/CartContext';
import CameroonPhoneInput, { formatCameroonPhone } from '../../components/common/CameroonPhoneInput';
import { usePreferences } from '../../context/PreferencesContext';
import { categoryLabel } from '../../services/categoryLabels';

export default function ProductDetails() {
  const { id }=useParams();
  const { language }=usePreferences();
  const { addItem }=useCart();
  const [product,setProduct]=useState(null);
  const [message,setMessage]=useState('');
  const [cartMessage,setCartMessage]=useState('');
  const [buyer,setBuyer]=useState({buyer_name:'',buyer_phone:'',quantity:'1',message:''});
  useEffect(()=>{
    if(!isSupabaseConfigured){
      setProduct(null);
      setMessage('Product details are unavailable because Supabase is not configured.');
      return;
    }
    let current=true;
    supabase.from('products').select('*').eq('id',id).eq('status','active').eq('is_available',true).maybeSingle()
      .then(({data,error})=>{
        if(!current)return;
        if(error){setMessage(error.message);return;}
        if(!data){setMessage('This product is unavailable or no longer listed.');return;}
        setProduct(data);
      }).catch(error=>{if(current)setMessage(error.message||'Could not load this product.');});
    return()=>{current=false;};
  },[id]);
  async function enquire(e){
    e.preventDefault();
    try {
      await api('/enquiries',{method:'POST',body:JSON.stringify({...buyer,buyer_phone:formatCameroonPhone(buyer.buyer_phone),quantity:Number(buyer.quantity),product_id:product.id})});
      setMessage('Your enquiry was sent successfully.');
      setBuyer({buyer_name:'',buyer_phone:'',quantity:'1',message:''});
    } catch(e){ setMessage(e.message); }
  }
  function addToCart(){
    try{addItem(product);setCartMessage('Added to cart.');}
    catch(error){setCartMessage(error.message);}
  }
  if(!product)return <main className="section"><p>{message||'Loading product...'}</p></main>;
  return <main className="section product-detail"><div className="panel"><ProductGallery product={product}/><div><small className="eyebrow">{categoryLabel(product.category, language)}</small><h2>{product.name}</h2><b>{Number(product.price).toLocaleString()} {product.currency}</b><p>{product.description}</p><button type="button" className="button" disabled={!product.quantity} onClick={addToCart}>{product.quantity?'Add to cart':'Out of stock'}</button>{cartMessage&&<p className="muted" role="status">{cartMessage}</p>}</div></div>
    <form className="panel auth" aria-label={`Enquiry for ${product.name}`} onSubmit={enquire}><h3><MessageCircle/> Enquire about this product</h3><p className="muted">Product: <b>{product.name}</b></p><input required placeholder="Your name" value={buyer.buyer_name} onChange={e=>setBuyer({...buyer,buyer_name:e.target.value})}/><label className="field-label">Phone / WhatsApp<CameroonPhoneInput required value={buyer.buyer_phone} onChange={buyer_phone=>setBuyer({...buyer,buyer_phone})}/></label><input required type="number" min="1" value={buyer.quantity} onChange={e=>setBuyer({...buyer,quantity:e.target.value})}/><textarea required minLength="5" placeholder="Message" value={buyer.message} onChange={e=>setBuyer({...buyer,message:e.target.value})}/><button className="button">Send enquiry</button>{message&&<p className="notice">{message}</p>}</form>
  </main>;
}
