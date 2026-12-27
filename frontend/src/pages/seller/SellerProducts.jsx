import React from 'react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, PlusCircle, Trash2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import SellerTabs from '../../components/layout/SellerTabs';
import { usePreferences } from '../../context/PreferencesContext';
import { categoryLabel } from '../../services/categoryLabels';

export default function SellerProducts({profile}){
  const canManage=profile?.seller_status==='active';
  const {language}=usePreferences();
  const [items,setItems]=useState([]);
  const [message,setMessage]=useState('');
  const [deletingProduct,setDeletingProduct]=useState(null);
  const [deleting,setDeleting]=useState(false);
  async function load(){try{const {data,error}=await supabase.from('products').select('*').eq('seller_id',profile.id).order('created_at',{ascending:false});if(error)throw error;setItems(data||[]);setMessage('');}catch(error){setMessage(`Supabase could not load your products: ${error.message}`);}}
  useEffect(()=>{load();},[]);
  async function remove(){
    if(!deletingProduct)return;
    setDeleting(true);setMessage('');
    try{const {error}=await supabase.rpc('seller_remove_product',{p_product_id:deletingProduct.id});if(error)throw error;setDeletingProduct(null);await load();setMessage('Product removed from your listings.');}
    catch(error){setMessage(`Supabase could not remove this product: ${error.message}`);}
    finally{setDeleting(false);}
  }
  return <main className="section">
    <div className="section-heading"><div><span className="eyebrow">SELLER CENTRE</span><h2>My products</h2><p className="muted">Manage photos, stock, and details for your listings.</p></div>{canManage&&<Link className="button" to="/seller/products/new"><PlusCircle size={16}/> Add product</Link>}</div>
    <SellerTabs profile={profile}/>
    {message&&<p className="notice" role="status">{message}</p>}
    <div className="panel seller-product-list"><div className="seller-list-heading"><div><span className="eyebrow">CATALOGUE</span><h3>Product listings</h3></div><span className="pill">{items.length} item{items.length===1?'':'s'}</span></div>
      {items.map(product=><div className="list-row seller-product-row" key={product.id}>
        <div className="seller-product-summary">{(product.image_url||product.images?.[0])?<img className="seller-product-thumb" src={product.image_url||product.images[0]} alt=""/>:<div className="seller-product-thumb seller-product-thumb-empty"><Package size={20}/></div>}<div><b>{product.name}</b><small>{categoryLabel(product.category,language)} · {Number(product.price).toLocaleString()} {product.currency} · Stock {product.quantity}</small></div></div>
        <div className="row-actions"><span className="pill">{product.status}</span><Link className="outline small" to={`/seller/products/${product.id}/edit`}>Edit</Link><button type="button" className="outline small danger" disabled={!canManage} onClick={()=>setDeletingProduct(product)}>Delete</button></div>
      </div>)}
      {!items.length&&!message&&<div className="seller-empty-list"><span><Package size={23}/></span><b>No product listings yet</b><p className="muted">Add your first product to start building your catalogue.</p><Link className="button small" to="/seller/products/new">Add your first product</Link></div>}
    </div>
    {deletingProduct&&<div className="confirm-backdrop" onMouseDown={event=>{if(event.target===event.currentTarget&&!deleting)setDeletingProduct(null);}}><section className="confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="delete-product-title" aria-describedby="delete-product-copy"><span className="confirm-icon"><Trash2 size={22}/></span><h2 id="delete-product-title">Delete this product?</h2><p id="delete-product-copy"><strong>{deletingProduct.name}</strong> will be removed from your product listings and marketplace. It will also be removed from buyers’ carts the next time they open them. This action cannot be undone.</p><div className="confirm-actions"><button type="button" className="outline" disabled={deleting} onClick={()=>setDeletingProduct(null)}>Keep product</button><button type="button" className="button danger-button" disabled={deleting} onClick={remove}>{deleting?'Deleting…':'Yes, delete product'}</button></div></section></div>}
  </main>;
}
