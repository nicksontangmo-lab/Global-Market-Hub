import React, { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import ProductCard from '../../components/products/ProductCard';
import { usePreferences } from '../../context/PreferencesContext';
import { categoryLabel } from '../../services/categoryLabels';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export default function Home() {
  const {language}=usePreferences();
  const [searchParams,setSearchParams]=useSearchParams();
  const [products,setProducts]=useState([]);
  const [search,setSearch]=useState('');
  const category=searchParams.get('category')||'';
  const [page,setPage]=useState(1);
  const [categoryError,setCategoryError]=useState('');
  const [productError,setProductError]=useState('');
  const [productLoading,setProductLoading]=useState(true);
  const [categories,setCategories]=useState([]);

  useEffect(()=>{
    let current=true;
    if(!isSupabaseConfigured){setCategoryError('Supabase is not configured. Live marketplace data is unavailable.');return()=>{current=false;};}
    supabase.from('categories').select('name').eq('is_active',true).order('sort_order').order('name')
      .then(({data,error:queryError})=>{
        if(!current)return;
        if(queryError){setCategoryError(queryError.message);return;}
        setCategoryError('');
        setCategories(Array.isArray(data)?data.map(item=>item.name):[]);
      }).catch(queryError=>{if(current)setCategoryError(queryError.message||'Could not load marketplace categories.');});
    return()=>{current=false;};
  },[]);

  useEffect(()=>{
    setPage(1);
    setProductLoading(true);
    if(!isSupabaseConfigured){setProducts([]);setProductError('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to the frontend environment.');setProductLoading(false);return;}
    let current=true;
    const timer=setTimeout(async()=>{
      let timeoutId;
      try {
        let query=supabase.from('products').select('*').eq('status','active').eq('is_available',true).order('created_at',{ascending:false}).limit(100);
        if(category)query=query.eq('category',category);
        if(search.trim())query=query.ilike('name',`%${search.trim().slice(0,80)}%`);
        const {data,error:queryError}=await Promise.race([
          query,
          new Promise((_,reject)=>{timeoutId=setTimeout(()=>reject(new Error('Marketplace products did not load in time. Check the connection and Supabase project status.')),15000);})
        ]);
        if(queryError)throw queryError;
        if(current){setProducts(Array.isArray(data)?data:[]);setProductError('');setProductLoading(false);}
      } catch(queryError) {
        if(current){setProducts([]);setProductError(`Supabase could not load products: ${queryError.message||'Check the products table, SELECT grant, and row level security policy.'}`);setProductLoading(false);}
      } finally {clearTimeout(timeoutId);}
    },250);
    return()=>{current=false;clearTimeout(timer);};
  },[search,category]);

  const pageSize=12;
  const pageCount=Math.max(1,Math.ceil(products.length/pageSize));
  const visibleProducts=products.slice((page-1)*pageSize,page*pageSize);
  function selectCategory(value){
    const next=new URLSearchParams(searchParams);
    if(value)next.set('category',value);else next.delete('category');
    setSearchParams(next,{replace:true});
  }
  const error=categoryError||productError;
  return <main>
    <section id="catalogue" className="section marketplace-section"><header className="marketplace-intro"><div><span className="eyebrow">GLOBAL MARKET HUB</span><h1>Find products. Compare sellers.</h1><p>Browse independent sellers and save products to your cart.</p></div><Link className="outline small" to="/seller/register">Become a seller</Link><label className="search marketplace-search"><Search/><input aria-label="Search products" placeholder="Search products..." value={search} onChange={e=>setSearch(e.target.value)}/></label></header>
      <div className="section-heading"><div><span className="eyebrow">THE MARKETPLACE</span><h2>Browse products</h2></div><span className="product-count">{products.length} listings</span></div>
      <div className="category-filter"><span className="category-filter-label">Category</span><div className="category-tabs" role="group" aria-label="Search by category"><button type="button" className={!category?'active':''} aria-pressed={!category} onClick={()=>selectCategory('')}>All</button>{categories.map(item=><button key={item} type="button" className={category===item?'active':''} aria-pressed={category===item} onClick={()=>selectCategory(item)}>{categoryLabel(item,language)}</button>)}</div></div>
      {error&&<p className="notice" role="alert">{error}</p>}
      <div className="grid">{visibleProducts.map(product=><ProductCard key={product.id} product={product}/>)}</div>
      {productLoading&&<div className="empty" role="status"><LoadingSpinner label="Loading products..."/></div>}
      {!productLoading&&!products.length&&!error&&<div className="empty">No products yet.</div>}
      {pageCount>1&&<div className="pagination"><button className="outline" disabled={page===1} onClick={()=>setPage(value=>value-1)}>Previous</button><span>Page {page} of {pageCount}</span><button className="outline" disabled={page===pageCount} onClick={()=>setPage(value=>value+1)}>Next</button></div>}
    </section>
  </main>;
}
