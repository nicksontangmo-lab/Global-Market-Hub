import React from 'react';
import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { isDemoMode } from '../../services/api';
import { supabase } from '../../utils/supabase';
import ProductCard from '../../components/products/ProductCard';
import { demoProducts } from '../../services/demoProducts';
import { usePreferences } from '../../context/PreferencesContext';
import { categoryLabel } from '../../services/categoryLabels';

const fallbackCategories = ['Electronics','Fashion','Home & Living','Beauty','Food & Agriculture','Other'];

export default function Home() {
  const {language}=usePreferences();
  const [products,setProducts]=useState([]);
  const [search,setSearch]=useState('');
  const [category,setCategory]=useState('');
  const [page,setPage]=useState(1);
  const [error,setError]=useState('');
  const [categories,setCategories]=useState(fallbackCategories);
  useEffect(()=>{
    if(isDemoMode)return;
    let current=true;
    (async()=>{
      const {data,error}=await supabase.from('categories').select('name').eq('is_active',true).order('sort_order').order('name');
      if(current&&!error&&Array.isArray(data)&&data.length)setCategories(data.map(item=>item.name));
    })().catch(()=>{});
    return()=>{current=false;};
  },[]);
  useEffect(()=>{
    if (isDemoMode) {
      const query = search.trim().toLowerCase();
      setProducts(demoProducts.filter(product => (!category || product.category === category) && (!query || `${product.name} ${product.category} ${product.description}`.toLowerCase().includes(query))));
      return;
    }
    
  },[search,category]);
  useEffect(()=>{
    setPage(1);
    if (isDemoMode) return;
    let current=true;
    const timer=setTimeout(async()=>{
      try {
        setError('');
        let query=supabase.from('products').select('*').eq('status','active').eq('is_available',true).order('created_at',{ascending:false}).limit(100);
        if(category)query=query.eq('category',category);
        if(search.trim())query=query.ilike('name',`%${search.trim().slice(0,80)}%`);
        const {data,error}=await query;
        if(error)throw error;
        if(current)setProducts(data||[]);
      }
      catch(e){ if(current){setProducts([]);setError(e.message||'Could not load products.');} }
    },250);
    return ()=>{current=false;clearTimeout(timer);};
  },[search,category]);
  const pageSize=12;
  const pageCount=Math.max(1,Math.ceil(products.length/pageSize));
  const visibleProducts=products.slice((page-1)*pageSize,page*pageSize);
  return <main>
    <section id="catalogue" className="section marketplace-section"><header className="marketplace-intro"><div><span className="eyebrow">GLOBAL MARKET HUB</span><h1>Find products. Connect directly.</h1><p>Browse independent sellers and send a request when you find what you need.</p></div><Link className="outline small" to="/seller/register">Become a seller</Link><label className="search marketplace-search"><Search/><input aria-label="Search products" placeholder="Search products..." value={search} onChange={e=>setSearch(e.target.value)}/></label></header>
      <div className="section-heading"><div><span className="eyebrow">THE MARKETPLACE</span><h2>Browse products</h2></div><span className="product-count">{products.length} listings</span></div>
      <div className="category-filter"><span className="category-filter-label">Category</span><div className="category-tabs" role="group" aria-label="Search by category"><button type="button" className={!category?'active':''} aria-pressed={!category} onClick={()=>setCategory('')}>All</button>{categories.map(item=><button key={item} type="button" className={category===item?'active':''} aria-pressed={category===item} onClick={()=>setCategory(item)}>{categoryLabel(item,language)}</button>)}</div></div>
      {isDemoMode&&<p className="notice" role="status">Preview mode: sample listings are shown. Connect Supabase to use live marketplace data.</p>}
      {error&&<p className="notice" role="alert">{error}. Check the Supabase connection and public read policies.</p>}
      <div className="grid">{visibleProducts.map(product=><ProductCard key={product.id} product={product}/>)}</div>
      {!products.length&&!error&&<div className="empty">No products match your search. Try another keyword or category.</div>}
      {pageCount>1&&<div className="pagination"><button className="outline" disabled={page===1} onClick={()=>setPage(value=>value-1)}>Previous</button><span>Page {page} of {pageCount}</span><button className="outline" disabled={page===pageCount} onClick={()=>setPage(value=>value+1)}>Next</button></div>}
    </section>
  </main>;
}
