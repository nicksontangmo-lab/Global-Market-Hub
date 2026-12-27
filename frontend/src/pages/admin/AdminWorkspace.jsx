import React from 'react';
import { usePreferences } from '../../context/PreferencesContext';
import { categoryLabel } from '../../services/categoryLabels';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Check, ExternalLink, FolderKanban, Package, Plus, ShieldCheck, Trash2, UserPlus, ShieldAlert, Pencil } from 'lucide-react';
import { api, supabase } from '../../services/api';
import CommissionPaymentForm from './CommissionPaymentForm';
import AdminTabs from '../../components/layout/AdminTabs';

const titles={products:'Product management',categories:'Category management',sales:'Sales management',commissions:'Commission management',agreements:'Commission agreements','sub-admins':'Sub-administrator access',reports:'Reports',settings:'Platform settings',activity:'Activity log'};
const subAdminPermissions=[
  ['sellers','Seller management','Approve sellers and review seller accounts.'],
  ['products','Product management','Review listings and update product status.'],
  ['enquiries','Buyer enquiries','View and manage buyer requests.'],
  ['sales','Sales management','Review sales and record confirmed orders.'],
  ['commissions','Commissions','Manage commission records and payments.'],
  ['reports','Reports','View marketplace performance summaries.']
];
const slugFromName=value=>String(value||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');

export default function AdminWorkspace({profile}){
  const {section}=useParams();
  const {language}=usePreferences();
  const [rows,setRows]=useState([]);
  const [message,setMessage]=useState('');
  const [loadError,setLoadError]=useState(false);
  const [editingSubAdmin,setEditingSubAdmin]=useState(false);
  const [revokeTarget,setRevokeTarget]=useState(null);
  const [revoking,setRevoking]=useState(false);
  const [categoryDrafts,setCategoryDrafts]=useState({});
  const [categorySaving,setCategorySaving]=useState('');
  const [categoryLoadState,setCategoryLoadState]=useState('loading');
  const [categoryReadOnly,setCategoryReadOnly]=useState(false);
  const [categoryDeleteTarget,setCategoryDeleteTarget]=useState(null);
  const [categoryDeleteBusy,setCategoryDeleteBusy]=useState(false);
  const [categoryEditTarget,setCategoryEditTarget]=useState(null);
  const [categoryEditForm,setCategoryEditForm]=useState({name:'',slug:'',sort_order:0});
  const [categoryEditBusy,setCategoryEditBusy]=useState(false);
  const [marketplaceActive,setMarketplaceActive]=useState(true);
  const [marketplaceSaving,setMarketplaceSaving]=useState(false);
  const [slugManuallyEdited,setSlugManuallyEdited]=useState(false);
  const [form,setForm]=useState({name:'',slug:'',sort_order:0,is_active:true,seller_id:'',commission_type:'percentage',rate:'',email:'',sub_admin_label:'',permissions:[],key:'',value:''});
  const endpoints={
    products:'/admin/products',categories:'/admin/categories',sales:'/admin/sales',commissions:'/admin/commissions',
    agreements:'/admin/agreements','sub-admins':'/admin/sub-admins',reports:'/admin/reports',settings:'/admin/settings',activity:'/admin/activity'
  };
  async function categoryRpc(action,values={}){
    const {data,error}=await supabase.rpc('admin_manage_category',{
      p_action:action,p_category_id:values.id||null,p_name:values.name??null,p_slug:values.slug??null,
      p_is_active:values.is_active??null,p_sort_order:values.sort_order??null
    });
    if(error)throw error;
    return data;
  }
  async function categoryRequest(path,options={}){
    try{return await api(path,options);}catch(apiError){
      const method=(options.method||'GET').toUpperCase();
      const id=path.match(/^\/admin\/categories\/([^/]+)$/)?.[1];
      let values={};try{values=options.body?JSON.parse(options.body):{};}catch{/* API validation will report malformed request data. */}
      let action='';
      if(method==='GET'&&path==='/admin/categories')action='list';
      else if(method==='POST'&&path==='/admin/categories')action='create';
      else if(method==='PATCH'&&id){action='update';values={...values,id};}
      else if(method==='DELETE'&&id){action='delete';values={id};}
      else throw apiError;
      try{return await categoryRpc(action,values);}catch(rpcError){
        const missingFunction=['PGRST202','42883'].includes(rpcError?.code);
        const message=missingFunction
          ? 'Category saving is not configured in the database yet. Apply database/migrations/023_admin_category_rpc.sql in Supabase, then refresh this page.'
          : `Category save failed. API: ${apiError.message}. Supabase: ${rpcError.message||'Permission or database error'}.`;
        const error=new Error(message);error.cause=rpcError;throw error;
      }
    }
  }
  async function load(){
    setLoadError(false);
    if(!endpoints[section]){setRows([]);return false;}
    if(section==='categories'){setCategoryLoadState('loading');setCategoryReadOnly(false);}
    try{
      const result=section==='categories'?await categoryRequest(endpoints[section]):await api(endpoints[section]);
      if(section==='reports'&&result&&typeof result==='object'&&!Array.isArray(result)){
        setRows({sales:Array.isArray(result.sales)?result.sales:[],commissions:Array.isArray(result.commissions)?result.commissions:[],enquiries:Array.isArray(result.enquiries)?result.enquiries:[]});
      }else if(Array.isArray(result)){
        setRows(result);
        if(section==='settings'){
          const activeSetting=result.find(row=>row.key==='marketplace_active');
          setMarketplaceActive(activeSetting?.value!==false);
        }
        if(section==='categories'){
          setCategoryDrafts(Object.fromEntries(result.map(category=>[category.id,String(category.sort_order??0)])));
          setCategoryLoadState(result.length?'ready':'empty');
        }
      }else if(Array.isArray(result?.data))setRows(result.data);
      else{
        setRows([]);
        setMessage('The server returned an unexpected response. Refresh this page or check the API connection.');
        setLoadError(true);
        if(section==='categories')setCategoryLoadState('error');
        return false;
      }
      setMessage('');
      return true;
    }catch(error){
      if(section==='categories'){
        const {data,error:directError}=await supabase.from('categories').select('id,name,slug,is_active,sort_order').order('sort_order').order('name');
        if(!directError&&Array.isArray(data)){
          let visibleCategories=data;
          if(profile?.role==='admin'&&data.length){
            const productCounts=await Promise.all(data.map(category=>supabase.from('products').select('id',{count:'exact',head:true}).eq('category',category.name)));
            if(productCounts.every(result=>!result.error))visibleCategories=data.map((category,index)=>({...category,product_count:productCounts[index].count||0}));
          }
          setRows(visibleCategories);
          setCategoryDrafts(Object.fromEntries(visibleCategories.map(category=>[category.id,String(category.sort_order??0)])));
          setCategoryReadOnly(true);
          setCategoryLoadState(visibleCategories.length?'readonly':'empty');
          setMessage(`Showing ${visibleCategories.length} saved marketplace categories. Editing requires the secure category function from migration 023.`);
          return true;
        }
        setRows([]);setCategoryReadOnly(true);setCategoryLoadState('error');
        setMessage(`Categories could not be loaded. API: ${error.message}. Supabase: ${directError?.message||'Category read failed'}.`);
        setLoadError(true);
        return false;
      }
      setRows([]);
      setMessage(error.message);
      setLoadError(true);
      return false;
    }
  }
  useEffect(()=>{load();},[section]);
  async function createCategory(e){e.preventDefault();setCategorySaving('new');setMessage('');try{await categoryRequest('/admin/categories',{method:'POST',body:JSON.stringify({...form,name:form.name.trim(),slug:form.slug.trim(),sort_order:Number(form.sort_order)})});setForm(previous=>({...previous,name:'',slug:'',sort_order:Array.isArray(rows)?rows.length:0}));setSlugManuallyEdited(false);if(await load())setMessage('Category added to the marketplace.');}catch(error){setMessage(error.message);}finally{setCategorySaving('');}}
  async function updateCategory(category,is_active){setCategorySaving(category.id);setMessage('');try{await categoryRequest(`/admin/categories/${category.id}`,{method:'PATCH',body:JSON.stringify({is_active})});if(await load())setMessage(`${category.name} is now ${is_active?'active':'hidden'}.`);}catch(error){setMessage(error.message);}finally{setCategorySaving('');}}
  async function positionCategory(category){const sort_order=Number(categoryDrafts[category.id]??category.sort_order??0);if(!Number.isInteger(sort_order)||sort_order<0){setMessage('Position must be a whole number starting at zero.');return;}if(sort_order===Number(category.sort_order??0))return;setCategorySaving(category.id);setMessage('');try{await categoryRequest(`/admin/categories/${category.id}`,{method:'PATCH',body:JSON.stringify({sort_order})});if(await load())setMessage(`${category.name} position saved.`);}catch(error){setMessage(error.message);}finally{setCategorySaving('');}}
  function editCategory(category){setCategoryEditTarget(category);setCategoryEditForm({name:category.name,slug:category.slug,sort_order:category.sort_order??0});setMessage('');}
  async function saveCategoryEdit(event){event.preventDefault();if(!categoryEditTarget)return;const sort_order=Number(categoryEditForm.sort_order);if(!Number.isInteger(sort_order)||sort_order<0){setMessage('Position must be a whole number starting at zero.');return;}setCategoryEditBusy(true);setMessage('');try{await categoryRequest(`/admin/categories/${categoryEditTarget.id}`,{method:'PATCH',body:JSON.stringify({name:categoryEditForm.name.trim(),slug:categoryEditForm.slug.trim(),sort_order})});const oldName=categoryEditTarget.name;setCategoryEditTarget(null);if(await load())setMessage(`${oldName} category updated.`);}catch(error){setMessage(error.message);}finally{setCategoryEditBusy(false);}}
  async function deleteCategory(){if(!categoryDeleteTarget)return;setCategoryDeleteBusy(true);setMessage('');try{await categoryRequest(`/admin/categories/${categoryDeleteTarget.id}`,{method:'DELETE'});const deletedName=categoryDeleteTarget.name;setCategoryDeleteTarget(null);if(await load())setMessage(`${deletedName} category deleted.`);}catch(error){setCategoryDeleteTarget(null);setMessage(error.message);}finally{setCategoryDeleteBusy(false);}}
  async function createAgreement(e){e.preventDefault();try{await api('/admin/agreements',{method:'POST',body:JSON.stringify({seller_id:form.seller_id,commission_type:form.commission_type,rate:Number(form.rate)})});load();setMessage('Commission agreement created.');}catch(e){setMessage(e.message);}}
  async function updateSubAdmin(e){e.preventDefault();try{await api('/admin/sub-admins',{method:'POST',body:JSON.stringify({email:form.email.trim(),sub_admin_label:form.sub_admin_label.trim()||null,permissions:form.permissions})});await load();setForm(previous=>({...previous,email:'',sub_admin_label:'',permissions:[]}));setEditingSubAdmin(false);setMessage('Sub-administrator access has been saved.');}catch(e){setMessage(e.message);}}
  async function revokeSubAdmin(){if(!revokeTarget)return;setRevoking(true);try{await api(`/admin/sub-admins/${revokeTarget.id}`,{method:'DELETE'});setRows(current=>Array.isArray(current)?current.filter(row=>row.id!==revokeTarget.id):current);setRevokeTarget(null);setMessage('Sub-administrator access was revoked. This account can no longer open admin tools.');}catch(e){setMessage(e.message);}finally{setRevoking(false);}}
  function editSubAdmin(row){setForm(previous=>({...previous,email:row.email||'',sub_admin_label:row.sub_admin_label||'',permissions:row.permissions||[]}));setEditingSubAdmin(true);window.scrollTo({top:0,behavior:'smooth'});setMessage(`Editing access for ${row.email||row.full_name||'sub-administrator'}.`);}
  async function saveSetting(e){e.preventDefault();try{let value=JSON.parse(form.value);await api(`/admin/settings/${encodeURIComponent(form.key)}`,{method:'PUT',body:JSON.stringify(value)});await load();setMessage('Setting saved.');}catch(e){setMessage(e.message);}}
  async function setMarketplaceStatus(nextValue){setMarketplaceSaving(true);setMessage('');try{try{await api('/admin/settings/marketplace_active',{method:'PUT',body:JSON.stringify(nextValue)});}catch{const {error}=await supabase.rpc('set_marketplace_active',{p_active:nextValue});if(error)throw error;}setMarketplaceActive(nextValue);setMessage(nextValue?'Marketplace activated.':'Marketplace paused.');}catch(error){setMessage(error.message);}finally{setMarketplaceSaving(false);}}

  function editSetting(row){setForm(previous=>({...previous,key:row.key,value:JSON.stringify(row.value,null,2)}));window.scrollTo({top:0,behavior:'smooth'});}

  function renderRows(){
    if(section==='reports'){
      if(Array.isArray(rows.sales))return <div className="stats"><div className="stat"><small>Sales</small><strong>{rows.sales.length}</strong></div><div className="stat"><small>Commissions</small><strong>{rows.commissions.length}</strong></div><div className="stat"><small>Enquiries</small><strong>{rows.enquiries.length}</strong></div></div>;
    }
    if(section==='settings')return rows.map(row=><article className="admin-setting-row" key={row.key}><div><span className="admin-setting-key">{row.key}</span><pre>{JSON.stringify(row.value,null,2)}</pre></div><button type="button" className="outline small" onClick={()=>editSetting(row)}>Edit setting</button></article>);
    if(section==='activity')return rows.map(row=><div className="list-row" key={row.id}><div><b>{row.action}</b><small>{row.entity_type} · {row.entity_id||''} · {new Date(row.created_at).toLocaleString()}</small></div></div>);
    if(section==='categories')return <div className="admin-category-list">{rows.map((category,index)=><article className="admin-category-card" key={category.id}>
      <div className="admin-category-card-identity"><span className="admin-category-icon"><FolderKanban size={19}/></span><div><b>{categoryLabel(category.name,language)}</b><small>{category.slug}</small><small>{category.product_count==null?'Product count unavailable':`${category.product_count} product${category.product_count===1?'':'s'}`}</small><span className={`admin-category-status${category.is_active?' is-active':''}`}>{category.is_active?'Visible in marketplace':'Hidden from marketplace'}</span></div></div>
      <label className="admin-category-position">Display position<div className="admin-category-position-control"><input aria-label={`Position for ${category.name}`} type="number" min="0" max="2147483647" step="1" inputMode="numeric" disabled={categoryReadOnly} value={categoryDrafts[category.id]??category.sort_order??index} onChange={event=>setCategoryDrafts(previous=>({...previous,[category.id]:event.target.value}))}/><button className="outline small" type="button" disabled={categoryReadOnly||categorySaving===category.id||Number(categoryDrafts[category.id]??category.sort_order??index)===Number(category.sort_order??index)} onClick={()=>positionCategory(category)}>{categorySaving===category.id?'Saving…':'Save'}</button></div></label>
      <label className="admin-category-toggle"><input type="checkbox" checked={Boolean(category.is_active)} disabled={categoryReadOnly||categorySaving===category.id} onChange={event=>updateCategory(category,event.target.checked)}/><span>Active</span></label>
      <Link className="outline small admin-category-preview" to={`/catalogue?category=${encodeURIComponent(category.name)}`}><ExternalLink size={14}/> Preview</Link><button type="button" className="outline small" disabled={categoryReadOnly||categorySaving===category.id} onClick={()=>editCategory(category)}><Pencil size={14}/> Edit</button>
      <button type="button" className="outline small danger admin-category-delete" disabled={categoryReadOnly||categorySaving===category.id} onClick={()=>setCategoryDeleteTarget(category)}><Trash2 size={15}/> Delete</button>
    </article>)}{!rows.length&&<div className="admin-category-empty"><span><FolderKanban size={24}/></span><b>{categoryLoadState==='loading'?'Loading saved categories?':categoryLoadState==='error'?'Saved categories could not be loaded':'No saved categories'}</b><p>{categoryLoadState==='loading'?'Connecting to the saved category list.':categoryLoadState==='error'?'Check the Supabase and marketplace API connection, then retry.':'There are no category records in this database.'}</p></div>}</div>;
    if(section==='products')return rows.map(product=><article className="admin-product-row" key={product.id}><div className="admin-product-row-image">{(product.image_url||product.images?.[0])?<img src={product.image_url||product.images[0]} alt=""/>:<span><Package size={20}/></span>}</div><div className="admin-product-row-details"><b>{product.name}</b><small>{categoryLabel(product.category||'Uncategorized',language)} · {product.seller?.full_name||'Seller'}</small><strong>{Number(product.price).toLocaleString()} {product.currency||'XAF'} · Stock {product.quantity}</strong></div><label className="admin-status-field">Listing status<select value={product.status} onChange={async event=>{try{await api(`/admin/products/${product.id}/status`,{method:'PATCH',body:JSON.stringify({status:event.target.value})});load();}catch(e){setMessage(e.message)}}}><option value="draft">Draft</option><option value="pending">Pending</option><option value="active">Active</option><option value="hidden">Hidden</option><option value="removed">Removed</option></select></label></article>);
    if(section==='commissions')return rows.map(c=><div className="list-row" key={c.id}><div><b>{Number(c.amount).toLocaleString()} {c.currency}</b><small>{c.seller?.full_name||c.seller_id} · Due {new Date(c.due_at).toLocaleString()}{c.status==='unpaid'&&new Date(c.due_at)<new Date()?' · OVERDUE':''}</small>{(c.payments||[]).map(payment=><small key={payment.id}>Paid {new Date(payment.confirmed_at).toLocaleString()} · {payment.method||'Method not recorded'} · {payment.reference||'No reference'}</small>)}</div>{c.status==='unpaid'?<CommissionPaymentForm commission={c} onPaid={load}/>:<span className="pill">{c.status}</span>}</div>);
    if(section==='sales')return rows.map(sale=><div className="list-row" key={sale.id}><div><b>{Number(sale.sale_amount).toLocaleString()} {sale.currency}</b><small>{sale.buyer_name||'Buyer'} · {new Date(sale.created_at).toLocaleString()}</small></div><span className="pill">{sale.status}</span></div>);
    if(section==='agreements')return rows.map(row=><div className="list-row" key={row.id}><div><b>{row.seller?.full_name||row.seller_id}</b><small>{row.commission_type} · {row.rate}</small></div></div>);
    if(section==='sub-admins')return <div className="admin-subadmin-list">{(Array.isArray(rows)?rows:[]).map(row=><article className="admin-subadmin-card" key={row.id}><div className="admin-subadmin-card-heading"><span className="admin-subadmin-avatar">{(row.sub_admin_label||row.full_name||row.email||'S').slice(0,1).toUpperCase()}</span><div><b>{row.sub_admin_label||row.full_name||'Sub-administrator'}</b>{row.sub_admin_label&&<small>{row.full_name||'Sub-administrator'}</small>}<small>{row.email}</small><small>{row.phone||'Phone not provided'} · {row.created_at?new Date(row.created_at).toLocaleDateString():'Account details'}</small></div><span className="pill">Active</span></div><div className="admin-permission-chips">{(Array.isArray(row.permissions)?row.permissions:[]).length?row.permissions.map(permission=><span className="admin-permission-chip" key={permission}>{permission}</span>):<span className="muted">No permissions assigned</span>}</div>{profile.role==='admin'&&<div className="admin-subadmin-actions"><button type="button" className="outline small" onClick={()=>editSubAdmin(row)}>Change permissions</button><button type="button" className="outline small danger" onClick={()=>setRevokeTarget(row)}>Revoke access</button></div>}</article>)}</div>;
    return rows.map((row,index)=><div className="list-row" key={row.id||index}><small>{JSON.stringify(row)}</small></div>);
  }

  return <main className={`section admin-workspace${section==='categories'?' admin-category-page':''}`}><div className="section-heading">{section==='categories'?<div><span className="eyebrow">MARKETPLACE SETUP</span><h2>{titles[section]}</h2><p className="muted">Create and organize the product categories buyers and sellers see across the marketplace.</p></div>:<h2>{titles[section]||'Administration'}</h2>}</div><AdminTabs profile={profile}/>{message&&!loadError&&<p className="notice" role="status">{message}</p>}{loadError&&<div className="admin-load-error" role="alert"><span>{language==='fr'&&message==='Request failed'?'La requête a échoué. Réessayez ou contactez l’assistance.':message}</span><button type="button" className="outline small" onClick={load}>{language==='fr'?'Réessayer':'Retry'}</button></div>}
    {section==='categories'&&<form className="panel admin-category-create" onSubmit={createCategory}><div className="admin-category-create-heading"><span className="admin-category-icon"><Plus size={20}/></span><div><h3>Add a category</h3><p className="muted">Give the category a clear name, URL slug, and place in the list.</p></div></div><div className="admin-category-create-grid"><label>Category name<input required minLength="2" maxLength="80" autoComplete="off" placeholder="e.g. Home & Living" value={form.name} onChange={event=>setForm(previous=>({...previous,name:event.target.value,slug:slugManuallyEdited?previous.slug:slugFromName(event.target.value)}))}/></label><label>URL slug<input required maxLength="80" pattern="[a-z0-9]+(?:-[a-z0-9]+)*" title="Use lowercase letters, numbers, and single hyphens." placeholder="home-living" value={form.slug} onChange={event=>{setSlugManuallyEdited(true);setForm(previous=>({...previous,slug:event.target.value.toLowerCase().replace(/\s+/g,'-')}));}}/><small>Lowercase letters and numbers separated by hyphens.</small></label><label>Display position<input required type="number" min="0" max="2147483647" step="1" inputMode="numeric" value={form.sort_order} onChange={event=>setForm(previous=>({...previous,sort_order:event.target.value}))}/><small>0 appears first. Use a higher number to show it later.</small></label><button className="button" disabled={categorySaving==='new'}><Plus size={16}/>{categorySaving==='new'?'Adding…':'Add category'}</button></div></form>}
    {section==='agreements'&&<form className="panel" onSubmit={createAgreement}><h3>Create agreement</h3><input required placeholder="Seller profile UUID" value={form.seller_id} onChange={e=>setForm({...form,seller_id:e.target.value})}/><select value={form.commission_type} onChange={e=>setForm({...form,commission_type:e.target.value})}><option value="percentage">Percentage</option><option value="fixed">Fixed</option></select><input required type="number" min="0" step="0.01" placeholder={form.commission_type==='percentage'?'Percentage rate':'Fixed amount'} value={form.rate} onChange={e=>setForm({...form,rate:e.target.value})}/><button className="button">Save agreement</button></form>}
    {section==='sub-admins'&&profile.role==='admin'&&<form className="panel admin-access-form" onSubmit={updateSubAdmin}><div className="admin-form-title"><span className="admin-form-icon"><UserPlus size={20}/></span><div><h3>{editingSubAdmin?'Update sub-administrator':'Add a sub-administrator'}</h3><p>Grant administrative access to a trusted existing account. Seller profiles remain separate from administration access.</p></div></div><label className="admin-input-label">Account email<input required type="email" autoComplete="email" placeholder="name@example.com" value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/></label><label className="admin-input-label">Optional display name<input maxLength="80" placeholder="e.g. Regional sales lead" value={form.sub_admin_label} onChange={e=>setForm(previous=>({...previous,sub_admin_label:e.target.value}))}/><small>Only administrators see this label. Leave blank to use the account name.</small></label><fieldset className="permission-switches"><legend>Access permissions</legend><p>Select which parts of the admin interface this account can use.</p>{subAdminPermissions.map(([key,label,description])=>{const enabled=form.permissions.includes(key);return <label className="permission-switch-row" key={key}><span className="permission-switch-copy"><strong>{label}</strong><small>{description}</small></span><span className={`permission-toggle${enabled?' is-on':''}`}><input type="checkbox" role="switch" aria-label={`${label} permission`} checked={enabled} onChange={event=>setForm(previous=>({...previous,permissions:event.target.checked?[...previous.permissions,key]:previous.permissions.filter(item=>item!==key)}))}/><span className="permission-toggle-track"><span/></span></span></label>})}</fieldset><div className="admin-form-footer"><span className="muted">{form.permissions.length} permission{form.permissions.length===1?'':'s'} selected</span><button className="button" disabled={!form.permissions.length}><ShieldCheck size={16}/> {editingSubAdmin?'Update access':'Save sub-admin access'}</button></div></form>}
    {section==='settings'&&profile.role==='admin'&&<><section className="panel marketplace-activation-setting"><div><span className="eyebrow">MARKETPLACE STATUS</span><h3>{marketplaceActive?'Marketplace is active':'Marketplace is paused'}</h3><p className="muted">Save the current availability state in platform settings. You can change it at any time.</p></div><label className={`permission-toggle${marketplaceActive?' is-on':''}`}><input type="checkbox" role="switch" aria-label="Marketplace active" checked={marketplaceActive} disabled={marketplaceSaving} onChange={event=>setMarketplaceStatus(event.target.checked)}/><span className="permission-toggle-track"><span/></span></label></section><form className="panel admin-settings-form" onSubmit={saveSetting}><div className="admin-form-title"><span className="admin-form-icon"><ShieldCheck size={20}/></span><div><h3>Platform settings</h3><p>Manage named configuration values used by the marketplace.</p></div></div><div className="admin-settings-fields"><label className="admin-input-label">Setting key<input required maxLength="100" pattern="[a-zA-Z0-9_.-]+" placeholder="site_name" value={form.key} onChange={e=>setForm({...form,key:e.target.value})}/><small>Use a short key with letters, numbers, dots, dashes, or underscores.</small></label><label className="admin-input-label">Value in JSON<textarea required spellCheck="false" rows="6" placeholder='{"name":"Global Market Hub"}' value={form.value} onChange={e=>setForm({...form,value:e.target.value})}/><small>Enter a valid JSON value. Text values need quotation marks.</small></label></div><div className="admin-settings-preview"><span><Check size={15}/> JSON preview</span><pre>{(()=>{try{return JSON.stringify(JSON.parse(form.value),null,2)}catch{return 'Enter valid JSON to preview this value.'}})()}</pre></div><div className="admin-form-footer"><span className="muted">Saving replaces the value stored under this key.</span><button className="button">Save setting</button></div></form></>}
    {section==='categories'?<section className="panel admin-category-management"><div className="admin-category-management-heading"><div><span className="eyebrow">CATEGORY ORDER</span><h3>Marketplace categories</h3><p className="muted">{Array.isArray(rows)?rows.length:0} categories · lower positions appear first.</p></div><Link className="outline small admin-category-marketplace-link" to="/catalogue"><ExternalLink size={15}/> View marketplace</Link><span className="admin-category-count">{Array.isArray(rows)?rows.length:0}</span></div>{renderRows()}</section>:(section==='sub-admins'||section==='settings'||section==='products')?<div className={`panel admin-records-panel admin-records-${section}`}><div className="admin-records-heading"><h3>{section==='sub-admins'?'Current sub-admins':section==='settings'?'Saved settings':'Marketplace listings'}</h3><span className="muted">{Array.isArray(rows)?rows.length:0} record{Array.isArray(rows)&&rows.length===1?'':'s'}</span></div>{renderRows()}{(!Array.isArray(rows)||!rows.length)&&<p className="muted admin-records-empty">Nothing here yet.</p>}</div>:<div className="panel">{renderRows()}</div>}
    {categoryDeleteTarget&&<div className="confirm-backdrop" onMouseDown={event=>{if(event.target===event.currentTarget&&!categoryDeleteBusy)setCategoryDeleteTarget(null);}}><section className="confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="delete-category-title" aria-describedby="delete-category-copy"><span className="confirm-icon"><ShieldAlert size={22}/></span><h2 id="delete-category-title">Delete category?</h2><p id="delete-category-copy">Are you sure you want to delete <strong>{categoryDeleteTarget.name}</strong>? It can be deleted only when no products use it and another active category remains. Product records will be kept.</p><p className="muted">Products assigned: {categoryDeleteTarget.product_count??'Count unavailable'}</p><div className="confirm-actions"><button type="button" className="outline" disabled={categoryDeleteBusy} onClick={()=>setCategoryDeleteTarget(null)}>Cancel</button><button type="button" className="button danger-button" disabled={categoryDeleteBusy||Number(categoryDeleteTarget.product_count)>0} onClick={deleteCategory}>{categoryDeleteBusy?'Deleting…':'Delete category'}</button></div></section></div>}
    {categoryEditTarget&&<div className="confirm-backdrop" onMouseDown={event=>{if(event.target===event.currentTarget&&!categoryEditBusy)setCategoryEditTarget(null);}}><form className="confirm-dialog admin-category-edit-dialog" onSubmit={saveCategoryEdit}><span className="confirm-icon"><Pencil size={22}/></span><h2>Edit category</h2><p className="muted">Renaming also updates the category on existing products.</p><label>Category name<input required minLength="2" maxLength="80" value={categoryEditForm.name} onChange={event=>setCategoryEditForm(previous=>({...previous,name:event.target.value,slug:previous.slug===slugFromName(previous.name)?slugFromName(event.target.value):previous.slug}))}/></label><label>URL slug<input required maxLength="80" pattern="[a-z0-9]+(?:-[a-z0-9]+)*" value={categoryEditForm.slug} onChange={event=>setCategoryEditForm(previous=>({...previous,slug:event.target.value.toLowerCase().replace(/\s+/g,'-')}))}/></label><label>Display position<input required type="number" min="0" max="2147483647" step="1" value={categoryEditForm.sort_order} onChange={event=>setCategoryEditForm(previous=>({...previous,sort_order:event.target.value}))}/></label><div className="confirm-actions"><button type="button" className="outline" disabled={categoryEditBusy} onClick={()=>setCategoryEditTarget(null)}>Cancel</button><button type="submit" className="button" disabled={categoryEditBusy}>{categoryEditBusy?'Saving…':'Save changes'}</button></div></form></div>}
    {revokeTarget&&<div className="confirm-backdrop" onMouseDown={event=>{if(event.target===event.currentTarget&&!revoking)setRevokeTarget(null);}}><section className="confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="revoke-subadmin-title" aria-describedby="revoke-subadmin-copy"><span className="confirm-icon"><ShieldAlert size={22}/></span><h2 id="revoke-subadmin-title">Revoke sub-admin access?</h2><p id="revoke-subadmin-copy"><strong>{revokeTarget.full_name||revokeTarget.email}</strong> will lose access to the admin dashboard and its tools. Their account and marketplace history will remain.</p><div className="confirm-actions"><button type="button" className="outline" disabled={revoking} onClick={()=>setRevokeTarget(null)}>Cancel</button><button type="button" className="button danger-button" disabled={revoking} onClick={revokeSubAdmin}>{revoking?'Revoking…':'Revoke access'}</button></div></section></div>}
  </main>;
}
