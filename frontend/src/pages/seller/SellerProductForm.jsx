import React from 'react';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Camera, ImagePlus, Plus, Trash2, Upload } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import SellerTabs from '../../components/layout/SellerTabs';
import { usePreferences } from '../../context/PreferencesContext';
import { categoryLabel } from '../../services/categoryLabels';

const blank={name:'',category:'',description:'',price:'',quantity:'0',currency:'XAF',image_url:'',images:[]};
const IMAGE_TARGET_BYTES=1.8*1024*1024;

function canvasBlob(canvas,quality){
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('This image could not be compressed. Try another photo.')),'image/jpeg',quality));
}

async function compressImage(file){
  if(file.size<=IMAGE_TARGET_BYTES)return file;
  if(file.size>30*1024*1024)throw new Error('This photo is too large to process. Choose an image under 30 MB.');
  let bitmap;
  try{bitmap=await createImageBitmap(file);}catch{throw new Error('This image format could not be opened. Choose a JPG, PNG, or WebP photo.');}
  try{
    let scale=Math.min(1,2000/Math.max(bitmap.width,bitmap.height));
    for(let attempt=0;attempt<8;attempt++){
      const canvas=document.createElement('canvas');
      canvas.width=Math.max(1,Math.round(bitmap.width*scale));
      canvas.height=Math.max(1,Math.round(bitmap.height*scale));
      const context=canvas.getContext('2d');
      if(!context)throw new Error('Image compression is unavailable in this browser.');
      context.fillStyle='#ffffff';context.fillRect(0,0,canvas.width,canvas.height);context.drawImage(bitmap,0,0,canvas.width,canvas.height);
      for(const quality of [0.86,0.74,0.62,0.5]){
        const blob=await canvasBlob(canvas,quality);
        if(blob.size<=IMAGE_TARGET_BYTES)return new File([blob],`${file.name.replace(/\.[^.]+$/,'')}.jpg`,{type:'image/jpeg',lastModified:Date.now()});
      }
      scale*=0.78;
    }
    throw new Error('This image could not be reduced enough. Please choose a smaller photo.');
  }finally{bitmap.close?.();}
}

export default function SellerProductForm({session,profile}){
  const canManage=profile?.seller_status==='active';
  const {language}=usePreferences();
  const {id}=useParams();
  const editing=Boolean(id);
  const navigate=useNavigate();
  const [form,setForm]=useState(blank);
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  const [photoOptionsOpen,setPhotoOptionsOpen]=useState(false);
  const [categories,setCategories]=useState([]);
  const uploadInput=useRef(null);
  const cameraInput=useRef(null);
  useEffect(()=>{
    supabase.from('categories').select('name').eq('is_active',true).order('sort_order').order('name').then(({data,error})=>{if(!error&&Array.isArray(data))setCategories(data.map(item=>item.name));});
  },[]);
  useEffect(()=>{
    if(!editing)return;
    supabase.from('products').select('*').eq('id',id).eq('seller_id',profile.id).maybeSingle().then(({data:product,error})=>{
      if(error)throw error;
      if(!product)throw new Error('Product not found in your listings.');
      setForm({...blank,...product,price:String(product.price),quantity:String(product.quantity),images:product.images?.length?product.images:(product.image_url?[product.image_url]:[])});
    }).catch(error=>setMessage(`Supabase could not load this product: ${error.message}`));
  },[editing,id,profile.id]);

  async function upload(event){
    if(!canManage){setMessage('Your seller account is still under review. You cannot submit or change information until it is approved.');return;}
    const files=[...(event.target.files||[])];
    if(!files.length)return;
    if(files.some(file=>!file.type.startsWith('image/'))){
      setMessage('Choose image files such as JPG, PNG, or WebP.');
      event.target.value='';
      return;
    }
    if(form.images.length+files.length>10){setMessage('You can add up to 10 product photos.');event.target.value='';return;}
    setBusy(true);
    try{
      const urls=[];
      for(const file of files){
        const compressed=await compressImage(file);
        const path=`${session.user.id}/${Date.now()}-${crypto.randomUUID()}-${compressed.name.replace(/[^a-zA-Z0-9.-]/g,'-')}`;
        const {error}=await supabase.storage.from('product-images').upload(path,compressed,{contentType:compressed.type,upsert:false});
        if(error)throw error;
        urls.push(supabase.storage.from('product-images').getPublicUrl(path).data.publicUrl);
      }
      const images=[...form.images,...urls];
      setForm(previous=>({...previous,images,image_url:images[0]||''}));
      setMessage(`${urls.length} photo${urls.length===1?'':'s'} added${files.some(file=>file.size>IMAGE_TARGET_BYTES)?' and optimized':''}.`);
    }catch(error){setMessage(error.message);}
    finally{setBusy(false);event.target.value='';}
  }

  function removeImage(image){
    const images=form.images.filter(item=>item!==image);
    setForm(previous=>({...previous,images,image_url:images[0]||''}));
  }

  async function submit(event){
    event.preventDefault();if(!canManage)return;setBusy(true);setMessage('');
    try{
      const payload={name:form.name.trim(),category:form.category,description:form.description||'',price:Number(form.price),quantity:Number(form.quantity),currency:form.currency,image_url:form.images[0]||null,images:form.images,is_available:form.is_available??true};
      const result=editing
        ? await supabase.from('products').update(payload).eq('id',id).eq('seller_id',profile.id).select().single()
        : await supabase.rpc('seller_submit_product',{p_product:payload});
      if(result.error)throw result.error;
      const saved=result.data;
      setMessage(editing?'Product updated.':'Product submitted for review.');
      if(!editing||saved?.id)navigate('/seller/products');
    }catch(error){setMessage(`Supabase could not save this product: ${error.message}`);}
    finally{setBusy(false);}
  }

  return <main className="section seller-editor-page"><div className="section-heading"><div><span className="eyebrow">SELLER CENTRE</span><h2>{editing?'Edit product':'Add a product'}</h2><p className="muted">Add clear details so buyers know what you offer.</p></div><Link className="outline" to="/seller/products">Back to products</Link></div><SellerTabs profile={profile}/>{message&&<p className="notice" role="status">{message}</p>}
    <form className="seller-editor-form" onSubmit={submit}><fieldset disabled={!canManage} className="seller-edit-fieldset">
      <section className="panel editor-section"><div className="editor-section-heading"><span className="editor-step">01</span><div><h3>Product information</h3><p>Name, category, and a useful description.</p></div></div>
        <label>Product name<input required minLength="2" maxLength="140" placeholder="e.g. Handwoven market basket" value={form.name} onChange={event=>setForm({...form,name:event.target.value})}/></label>
        <label>Category<select value={form.category} onChange={event=>setForm({...form,category:event.target.value})}>{[...new Set([...categories,form.category].filter(Boolean))].map(category=><option key={category} value={category}>{categoryLabel(category,language)}</option>)}</select></label>
        <label>Description<textarea maxLength="3000" rows="5" placeholder="Describe the product, materials, or features buyers should know." value={form.description||''} onChange={event=>setForm({...form,description:event.target.value})}/></label>
      </section>
      <section className="panel editor-section"><div className="editor-section-heading"><span className="editor-step">02</span><div><h3>Price and inventory</h3><p>Set the price and available stock.</p></div></div>
        <div className="editor-fields-row"><label>Price<input required type="number" min="0.01" step="0.01" placeholder="0.00" value={form.price} onChange={event=>setForm({...form,price:event.target.value})}/></label><label>Currency<input required minLength="3" maxLength="3" value={form.currency} onChange={event=>setForm({...form,currency:event.target.value.toUpperCase()})}/></label><label>Inventory<input required type="number" min="0" step="1" value={form.quantity} onChange={event=>setForm({...form,quantity:event.target.value})}/></label></div>
      </section>
      <section className="panel editor-section"><div className="editor-section-heading"><span className="editor-step">03</span><div><h3>Product photos</h3><p>Add up to 10 clear photos. Large images are automatically compressed.</p></div></div>
        <input ref={uploadInput} className="visually-hidden" type="file" accept="image/*" multiple onChange={upload}/>
        <input ref={cameraInput} className="visually-hidden" type="file" accept="image/*" capture="environment" onChange={upload}/>
        <div className="product-photo-grid">
          {form.images.map((image,index)=><div className="product-photo-tile" key={image}><img src={image} alt={`Product photo ${index+1}`}/><span className="product-photo-label">{index===0?'Cover photo':`Photo ${index+1}`}</span><button type="button" className="photo-remove" aria-label={`Remove photo ${index+1}`} onClick={()=>removeImage(image)}><Trash2 size={15}/></button></div>)}
          {form.images.length<10&&<div className="add-photo-wrap"><button type="button" className="add-photo-tile" aria-expanded={photoOptionsOpen} onClick={()=>setPhotoOptionsOpen(value=>!value)}><span className="add-photo-plus"><Plus size={27}/></span><span>Add photo</span></button>{photoOptionsOpen&&<div className="photo-source-actions"><button type="button" className="outline small" onClick={()=>cameraInput.current?.click()}><Camera size={15}/> Take photo</button><button type="button" className="outline small" onClick={()=>uploadInput.current?.click()}><Upload size={15}/> Upload file</button></div>}</div>}
        </div>
        <p className="muted photo-helper"><ImagePlus size={15}/> First photo is used as the listing cover. JPG, PNG, or WebP supported.</p>
      </section>
      <div className="editor-actions"><span className="muted">You can edit these details later.</span><button className="button" disabled={busy}>{busy?'Saving...':editing?'Save changes':'Submit product for review'}</button></div>
    </fieldset></form>
  </main>;
}
