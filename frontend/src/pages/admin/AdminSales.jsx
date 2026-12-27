import React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import AdminTabs from '../../components/layout/AdminTabs';

export default function AdminSales({create=false,profile}){
  const [searchParams]=useSearchParams();
  const navigate=useNavigate();
  const [sales,setSales]=useState([]);
  const [sellers,setSellers]=useState([]);
  const [products,setProducts]=useState([]);
  const [message,setMessage]=useState('');
  const [isSubmitting,setIsSubmitting]=useState(false);
  const [saleConfirmOpen,setSaleConfirmOpen]=useState(false);
  const [form,setForm]=useState({seller_id:'',buyer_name:'',buyer_email:'',currency:'XAF',items:[{product_id:'',quantity:1}]});
  const sellerProducts=useMemo(()=>products.filter(product=>product.seller_id===form.seller_id&&product.status==='active'),[products,form.seller_id]);
  const selectedProducts=form.items.map(item=>products.find(product=>product.id===item.product_id)).filter(Boolean);
  const currency=selectedProducts[0]?.currency||'XAF';
  const estimatedTotal=form.items.reduce((total,item)=>{const product=products.find(row=>row.id===item.product_id);return total+(product?Number(product.price)*Number(item.quantity||0):0);},0);

  useEffect(()=>{
    async function load(){
      try{
        const [salesResult,sellerResult,productResult]=await Promise.all([
          supabase.from('sales').select('*, items:sale_items(*), commission:commissions(*)').order('created_at',{ascending:false}),
          supabase.from('profiles').select('id,full_name,email,seller_status').eq('role','seller').eq('seller_status','active'),
          supabase.from('products').select('id,seller_id,name,price,currency,quantity,status').eq('status','active').eq('is_available',true).gt('quantity',0).order('name')
        ]);
        for(const result of [salesResult,sellerResult,productResult])if(result.error)throw result.error;
        const sellerIds=(sellerResult.data||[]).map(row=>row.id);
        const {data:businessRows,error:businessError}=sellerIds.length?await supabase.from('sellers').select('id,business_name').in('id',sellerIds):{data:[],error:null};if(businessError)throw businessError;
        const businessById=new Map((businessRows||[]).map(row=>[row.id,row]));
        const saleRows=salesResult.data||[], sellerRows=(sellerResult.data||[]).map(row=>({...row,seller:businessById.get(row.id)||null})), productRows=productResult.data||[];
        setSales(saleRows);setSellers(sellerRows);setProducts(productRows);
        const enquiryId=searchParams.get('enquiry_id');
        if(enquiryId){
            const {data:enquiryRows,error}=await supabase.from('enquiries').select('*').eq('id',enquiryId);if(error)throw error;
          const enquiry=enquiryRows.find(row=>row.id===enquiryId);
          if(enquiry){
            const product=productRows.find(row=>row.id===enquiry.product_id);
            setForm(previous=>({...previous,seller_id:product?.seller_id||'',buyer_name:enquiry.buyer_name,buyer_email:enquiry.buyer_email,items:product?[{product_id:product.id,quantity:enquiry.quantity||1}]:previous.items}));
          }
        }
      }catch(error){setMessage(`Supabase could not load sales: ${error.message}`);}
    }
    load();
  },[searchParams]);

  function setItem(index,changes){
    setForm(previous=>({...previous,items:previous.items.map((item,itemIndex)=>itemIndex===index?{...item,...changes}:item)}));
  }
  async function submit(event){
    event.preventDefault();
    if(isSubmitting)return;
    try{
      if(!form.seller_id)throw new Error('Choose a seller.');
      const selectedProducts=form.items.map(item=>products.find(product=>product.id===item.product_id));
      if(selectedProducts.some(product=>!product))throw new Error('Choose an active product for every sale item.');
      if(new Set(form.items.map(item=>item.product_id)).size!==form.items.length)throw new Error('A product may only appear once in a sale.');
      const invalidItem=form.items.find((item,index)=>{
        const quantity=Number(item.quantity);
        const product=selectedProducts[index];
        return !Number.isInteger(quantity)||quantity<1||quantity>Number(product.quantity)||product.seller_id!==form.seller_id;
      });
      if(invalidItem)throw new Error('Check product quantities and seller assignments.');
      const currency=selectedProducts[0].currency||'XAF';
      if(selectedProducts.some(product=>(product.currency||'XAF')!==currency))throw new Error('A sale must use products with the same currency.');
      setSaleConfirmOpen(true);
    }catch(error){setMessage(`Supabase could not save or load the sale: ${error.message}`);}
  }
  async function recordSale(){
    if(isSubmitting)return;
    const enquiryId=searchParams.get('enquiry_id');
    const currentProducts=form.items.map(item=>products.find(product=>product.id===item.product_id));
    if(currentProducts.some(product=>!product)){setMessage('Choose an active product for every sale item.');setSaleConfirmOpen(false);return;}
    const currentCurrency=currentProducts[0].currency||'XAF';
    setIsSubmitting(true);
    setSaleConfirmOpen(false);
    try{
      const {data:actorData,error:actorError}=await supabase.auth.getUser();if(actorError)throw actorError;
      const {data:result,error}=await supabase.rpc('record_marketplace_sale',{p_seller_id:form.seller_id,p_enquiry_id:enquiryId||null,p_buyer_name:form.buyer_name||null,p_buyer_email:form.buyer_email||null,p_currency:currentCurrency,p_items:form.items.map(item=>({product_id:item.product_id,quantity:Number(item.quantity)})),p_actor_id:actorData.user.id});if(error)throw error;
      setMessage(`Sale recorded. Commission ${Number(result.commission_amount).toLocaleString()} ${currentCurrency} is due ${new Date(result.due_at).toLocaleString()}.`);
      const [nextSales,nextProducts]=await Promise.all([supabase.from('sales').select('*, items:sale_items(*), commission:commissions(*)').order('created_at',{ascending:false}),supabase.from('products').select('id,seller_id,name,price,currency,quantity,status').eq('status','active').eq('is_available',true).gt('quantity',0).order('name')]);
      if(nextSales.error||nextProducts.error)throw nextSales.error||nextProducts.error;
      setSales(nextSales.data||[]);setProducts(nextProducts.data||[]);
      setForm({seller_id:'',buyer_name:'',buyer_email:'',currency:'XAF',items:[{product_id:'',quantity:1}]});
      if(enquiryId)navigate('/admin/sales/new',{replace:true});
    }catch(error){setMessage(`Supabase could not save or load the sale: ${error.message}`);}
    finally{setIsSubmitting(false);}
  }

  if(create)return <main className="section"><div className="section-heading"><h2>Record confirmed sale</h2><Link to="/admin/sales">Sales history</Link></div><AdminTabs profile={profile}/>{message&&<p className="notice" role="status">{message}</p>}
    <form className="panel auth wide-form" onSubmit={submit}>
      <label>Seller<select required value={form.seller_id} onChange={event=>setForm(previous=>({...previous,seller_id:event.target.value,items:[{product_id:'',quantity:1}]}))}><option value="">Choose seller</option>{sellers.map(seller=><option key={seller.id} value={seller.id}>{seller.seller?.business_name||seller.full_name||seller.email} ({seller.seller_status})</option>)}</select></label>
      <div className="row"><input placeholder="Buyer name" value={form.buyer_name} onChange={event=>setForm({...form,buyer_name:event.target.value})}/><input type="email" placeholder="Buyer email" value={form.buyer_email} onChange={event=>setForm({...form,buyer_email:event.target.value})}/></div>
      {form.items.map((item,index)=>{
        const selectedProduct=sellerProducts.find(product=>product.id===item.product_id);
        return <div className="row sale-item" key={index}><select required value={item.product_id} onChange={event=>setItem(index,{product_id:event.target.value,quantity:1})}><option value="">Choose active product</option>{sellerProducts.map(product=><option key={product.id} value={product.id}>{product.name} · {Number(product.price).toLocaleString()} {product.currency} · Stock {product.quantity}</option>)}</select><input required type="number" min="1" max={selectedProduct?.quantity||undefined} step="1" value={item.quantity} onChange={event=>setItem(index,{quantity:event.target.value})}/>{form.items.length>1&&<button type="button" className="outline small" onClick={()=>setForm(previous=>({...previous,items:previous.items.filter((_,itemIndex)=>itemIndex!==index)}))}>Remove</button>}</div>;
      })}
      <button type="button" className="outline" disabled={!form.seller_id||sellerProducts.length===0} onClick={()=>setForm(previous=>({...previous,items:[...previous.items,{product_id:'',quantity:1}]}))}>Add product</button>
      <p className="muted">Prices, inventory, commission and the 48-hour payment deadline are verified and calculated by the server.</p>
      <button className="button" disabled={isSubmitting}>{isSubmitting?'Recording...':'Record sale'}</button>
    </form>
    {saleConfirmOpen&&<div className="confirm-backdrop" onMouseDown={event=>{if(event.target===event.currentTarget&&!isSubmitting)setSaleConfirmOpen(false);}}><section className="confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="record-sale-confirm-title" aria-describedby="record-sale-confirm-copy"><h2 id="record-sale-confirm-title">Record this sale?</h2><p id="record-sale-confirm-copy">This records a sale for <strong>{form.buyer_name||'this buyer'}</strong> totaling <strong>{estimatedTotal.toLocaleString()} {currency}</strong>, updates product inventory, and creates the commission obligation.</p><div className="confirm-actions"><button type="button" className="outline" disabled={isSubmitting} onClick={()=>setSaleConfirmOpen(false)}>Cancel</button><button type="button" className="button" disabled={isSubmitting} onClick={recordSale}>{isSubmitting?'Recording…':'Confirm and record sale'}</button></div></section></div>}
  </main>;

  return <main className="section"><div className="section-heading"><h2>Sales management</h2><Link className="button" to="/admin/sales/new">Record sale</Link></div><AdminTabs profile={profile}/>{message&&<p className="notice">{message}</p>}<div className="panel">{sales.map(sale=><div className="list-row" key={sale.id}><div><b>{Number(sale.sale_amount).toLocaleString()} {sale.currency}</b><small>{sale.buyer_name||'Buyer'} · {new Date(sale.created_at).toLocaleString()} · {sale.items?.length||0} item(s)</small></div><span className="pill">{sale.status}</span></div>)}{!sales.length&&!message&&<p className="muted">No sales recorded.</p>}</div></main>;
}
