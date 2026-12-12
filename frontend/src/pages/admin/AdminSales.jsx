import React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../../services/api';
import AdminTabs from '../../components/layout/AdminTabs';

export default function AdminSales({create=false,profile}){
  const [searchParams]=useSearchParams();
  const navigate=useNavigate();
  const [sales,setSales]=useState([]);
  const [sellers,setSellers]=useState([]);
  const [products,setProducts]=useState([]);
  const [message,setMessage]=useState('');
  const [isSubmitting,setIsSubmitting]=useState(false);
  const [form,setForm]=useState({seller_id:'',buyer_name:'',buyer_email:'',currency:'XAF',items:[{product_id:'',quantity:1}]});
  const sellerProducts=useMemo(()=>products.filter(product=>product.seller_id===form.seller_id&&product.status==='active'),[products,form.seller_id]);

  useEffect(()=>{
    async function load(){
      try{
        const [saleRows,options]=await Promise.all([api('/admin/sales'),api('/admin/sales/options')]);
        const {sellerRows,productRows}={sellerRows:options.sellers,productRows:options.products};
        setSales(saleRows);setSellers(sellerRows);setProducts(productRows);
        const enquiryId=searchParams.get('enquiry_id');
        if(enquiryId){
          const enquiryRows=await api('/admin/enquiries');
          const enquiry=enquiryRows.find(row=>row.id===enquiryId);
          if(enquiry){
            const product=productRows.find(row=>row.id===enquiry.product_id);
            setForm(previous=>({...previous,seller_id:product?.seller_id||'',buyer_name:enquiry.buyer_name,buyer_email:enquiry.buyer_email,items:product?[{product_id:product.id,quantity:enquiry.quantity||1}]:previous.items}));
          }
        }
      }catch(error){setMessage(error.message);}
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
      const enquiryId=searchParams.get('enquiry_id');
      setIsSubmitting(true);
      const result=await api('/admin/sales',{method:'POST',body:JSON.stringify({
        seller_id:form.seller_id,enquiry_id:enquiryId||undefined,buyer_name:form.buyer_name||undefined,
        buyer_email:form.buyer_email||undefined,currency,
        items:form.items.map(item=>({product_id:item.product_id,quantity:Number(item.quantity)}))
      })});
      setMessage(`Sale recorded. Commission ${Number(result.commission_amount).toLocaleString()} ${currency} is due ${new Date(result.due_at).toLocaleString()}.`);
      const [nextSales,nextOptions]=await Promise.all([api('/admin/sales'),api('/admin/sales/options')]);
      setSales(nextSales);
      setSellers(nextOptions.sellers||[]);
      setProducts(nextOptions.products||[]);
      setForm({seller_id:'',buyer_name:'',buyer_email:'',currency:'XAF',items:[{product_id:'',quantity:1}]});
      if(enquiryId)navigate('/admin/sales/new',{replace:true});
    }catch(error){setMessage(error.message);}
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
  </main>;

  return <main className="section"><div className="section-heading"><h2>Sales management</h2><Link className="button" to="/admin/sales/new">Record sale</Link></div><AdminTabs profile={profile}/>{message&&<p className="notice">{message}</p>}<div className="panel">{sales.map(sale=><div className="list-row" key={sale.id}><div><b>{Number(sale.sale_amount).toLocaleString()} {sale.currency}</b><small>{sale.buyer_name||'Buyer'} · {new Date(sale.created_at).toLocaleString()} · {sale.items?.length||0} item(s)</small></div><span className="pill">{sale.status}</span></div>)}{!sales.length&&!message&&<p className="muted">No sales recorded.</p>}</div></main>;
}
