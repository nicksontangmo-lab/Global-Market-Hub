import { demoProducts } from './demoProducts';
import { supabase } from '../utils/supabase';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY || '';
export const isDemoMode = !supabaseUrl || !supabaseKey || supabaseUrl.includes('YOUR_PROJECT') || supabaseKey.includes('YOUR_SUPABASE');

export { supabase };

const defaultApiOrigin = typeof window === 'undefined'
  ? ''
  : import.meta.env.PROD
    ? window.location.origin
    : `${window.location.protocol}//${window.location.hostname}:4000`;
const configuredApi = (import.meta.env.VITE_API_URL || defaultApiOrigin).replace(/\/$/, '');
export const API = configuredApi
  ? configuredApi.endsWith('/api') ? configuredApi : `${configuredApi}/api`
  : '/api';
const previewProductsKey = 'gmh-preview-seller-products';
const previewProfileKey = 'gmh-preview-seller-profile';
const previewAdminSubAdminsKey = 'gmh-preview-admin-subadmins';
const previewAdminSettingsKey = 'gmh-preview-admin-settings';
const previewAdminCategoriesKey = 'gmh-preview-admin-categories';
let previewProductsCache = null;
let previewProfileCache = null;
let previewAdminSubAdminsCache = null;
let previewAdminSettingsCache = null;
let previewAdminCategoriesCache = null;

function getFrontendPreviewRole() {
  if (!import.meta.env.DEV || !isDemoMode) return null;
  try {
    const role = sessionStorage.getItem('gmh-frontend-preview-role');
    return ['buyer','seller','admin','sub_admin'].includes(role) ? role : null;
  } catch {
    return null;
  }
}

function previewApiResponse(path) {
  const route = path.split('?')[0];
  const enquiry = {
    id: 'preview-enquiry-1', product_id: demoProducts[0].id,
    buyer_name: 'Preview buyer', buyer_email: null, buyer_phone: '+237612345678',
    quantity: 2, message: 'I would like to learn more about availability.', status: 'new',
    product: { name: demoProducts[0].name }
  };
  const sellerProducts = getPreviewSellerProducts();

  if (route === '/buyer/dashboard') return {
    profile: { full_name: 'Preview buyer', email: 'buyer@preview.local' },
    enquiries: [enquiry], sales: []
  };
  if (route === '/seller/dashboard') return {
    productCount: sellerProducts.length, salesCount: 2, salesTotal: 68500,
    commissions: [{ status: 'unpaid', amount: 4200 }]
  };
  if (route === '/seller/profile') return getPreviewSellerProfile();
  if (route === '/seller/products' || route === '/admin/products') return sellerProducts;
  if (route === '/seller/enquiries' || route === '/admin/enquiries') return [enquiry];
  if (route === '/seller/sales' || route === '/seller/commissions' || route === '/admin/sales' || route === '/admin/commissions' || route === '/admin/agreements' || route === '/admin/activity') return [];
  if (route === '/admin/sub-admins') return getPreviewAdminSubAdmins();
  if (route === '/admin/settings') return getPreviewAdminSettings();
  if (route === '/admin/overview') return {
    sellerCount: 3, productCount: sellerProducts.length, unpaidCommissionCount: 1,
    newEnquiryCount: 1, salesCount: 2, salesTotal: 68500
  };
  if (route === '/admin/sales/options') return { sellers: [], products: sellerProducts };
  if (route === '/admin/categories' || route === '/categories') return getPreviewAdminCategories().filter(category => route === '/admin/categories' || category.is_active);
  if (route === '/admin/reports') return { sales: [], commissions: [], enquiries: [enquiry] };
  return [];
}

function getPreviewAdminCategories(){
  if(previewAdminCategoriesCache)return previewAdminCategoriesCache;
  try{previewAdminCategoriesCache=JSON.parse(sessionStorage.getItem(previewAdminCategoriesKey)||'null');}catch{previewAdminCategoriesCache=null;}
  if(!Array.isArray(previewAdminCategoriesCache))previewAdminCategoriesCache=['Electronics','Fashion','Home & Living','Beauty','Food & Agriculture','Other'].map((name,index)=>({id:`preview-category-${index}`,name,slug:name.toLowerCase().replaceAll(' ','-'),is_active:true,sort_order:index}));
  return previewAdminCategoriesCache;
}

function getPreviewSellerProducts(){
  if(previewProductsCache)return previewProductsCache;
  try{
    const saved=sessionStorage.getItem(previewProductsKey);
    previewProductsCache=saved?JSON.parse(saved):null;
  }catch{previewProductsCache=null;}
  if(!Array.isArray(previewProductsCache))previewProductsCache=demoProducts.map(product=>({...product,status:'active',seller_id:'preview-seller',seller:{full_name:'Preview seller'}}));
  return previewProductsCache;
}

function getPreviewSellerProfile(){
  if(previewProfileCache)return previewProfileCache;
  try{previewProfileCache=JSON.parse(sessionStorage.getItem(previewProfileKey)||'null');}catch{previewProfileCache=null;}
  if(!previewProfileCache)previewProfileCache={full_name:'Preview seller',phone:'+237612345678',business_name:'Example Local Goods',business_description:'A sample seller profile for layout preview.',address:'Douala, Cameroon'};
  return previewProfileCache;
}

function getPreviewAdminSubAdmins(){
  if(previewAdminSubAdminsCache)return previewAdminSubAdminsCache;
  try{previewAdminSubAdminsCache=JSON.parse(sessionStorage.getItem(previewAdminSubAdminsKey)||'null');}catch{previewAdminSubAdminsCache=null;}
  if(!Array.isArray(previewAdminSubAdminsCache))previewAdminSubAdminsCache=[];
  return previewAdminSubAdminsCache;
}

function getPreviewAdminSettings(){
  if(previewAdminSettingsCache)return previewAdminSettingsCache;
  try{previewAdminSettingsCache=JSON.parse(sessionStorage.getItem(previewAdminSettingsKey)||'null');}catch{previewAdminSettingsCache=null;}
  if(!Array.isArray(previewAdminSettingsCache))previewAdminSettingsCache=[];
  return previewAdminSettingsCache;
}

function previewSellerProductRequest(path,options){
  const match=path.split('?')[0].match(/^\/seller\/products(?:\/([^/]+))?$/);
  if(!match)return undefined;
  const method=(options.method||'GET').toUpperCase();
  const products=getPreviewSellerProducts();
  if(method==='GET')return match[1]?products.find(product=>product.id===match[1])||null:products;
  let result=null;
  if(method==='POST'){
    const input=JSON.parse(options.body||'{}');
    result={...input,id:`preview-product-${Date.now()}`,status:'pending',seller_id:'preview-seller',created_at:new Date().toISOString()};
    products.unshift(result);
  }else if(method==='PATCH'){
    const index=products.findIndex(product=>product.id===match[1]);
    if(index>=0){products[index]={...products[index],...JSON.parse(options.body||'{}')};result=products[index];}
  }else if(method==='DELETE'){
    previewProductsCache=products.filter(product=>product.id!==match[1]);
    result=null;
  }
  if(['POST','PATCH'].includes(method))previewProductsCache=products;
  try{sessionStorage.setItem(previewProductsKey,JSON.stringify(previewProductsCache));}catch{/* Preview edits remain in memory for this page session. */}
  return result;
}

export async function api(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const previewRole=getFrontendPreviewRole();
  const categoryRoute=path.split('?')[0];
  if(previewRole==='admin'&&categoryRoute==='/admin/categories'&&method==='POST'){
    const input=JSON.parse(options.body||'{}');
    const categories=getPreviewAdminCategories();
    const category={...input,id:`preview-category-${Date.now()}`,sort_order:Number(input.sort_order)||0};
    categories.push(category);categories.sort((a,b)=>(a.sort_order??0)-(b.sort_order??0)||a.name.localeCompare(b.name));
    previewAdminCategoriesCache=categories;
    try{sessionStorage.setItem(previewAdminCategoriesKey,JSON.stringify(categories));}catch{/* Keep preview categories in memory. */}
    return category;
  }
  const previewCategoryMatch=categoryRoute.match(/^\/admin\/categories\/([^/]+)$/);
  if(previewRole==='admin'&&previewCategoryMatch&&method==='PATCH'){
    const categories=getPreviewAdminCategories();
    const category=categories.find(item=>item.id===previewCategoryMatch[1]);
    if(!category)throw new Error('Category not found.');
    Object.assign(category,JSON.parse(options.body||'{}'));
    categories.sort((a,b)=>(a.sort_order??0)-(b.sort_order??0)||a.name.localeCompare(b.name));
    previewAdminCategoriesCache=categories;
    try{sessionStorage.setItem(previewAdminCategoriesKey,JSON.stringify(categories));}catch{/* Keep preview categories in memory. */}
    return category;
  }
  if(previewRole==='admin'&&previewCategoryMatch&&method==='DELETE'){
    const categories=getPreviewAdminCategories();
    const index=categories.findIndex(item=>item.id===previewCategoryMatch[1]);
    if(index<0)throw new Error('Category not found.');
    const usedBy=(getPreviewSellerProducts()||[]).filter(product=>product.category===categories[index].name).length;
    if(usedBy)throw new Error(`This category is used by ${usedBy} product${usedBy===1?'':'s'}. Reassign those products before deleting it.`);
    if(categories.length<=1&&categories[index].is_active)throw new Error('Keep at least one active category.');
    categories.splice(index,1);
    previewAdminCategoriesCache=categories;
    try{sessionStorage.setItem(previewAdminCategoriesKey,JSON.stringify(categories));}catch{/* Keep preview categories in memory. */}
    return {deleted:true,id:previewCategoryMatch[1]};
  }
  if(previewRole==='seller'&&path.split('?')[0].startsWith('/seller/products'))return previewSellerProductRequest(path,options);
  if(previewRole==='seller'&&path.split('?')[0]==='/seller/profile'){
    if(method==='GET')return getPreviewSellerProfile();
    if(method==='PATCH'){
      previewProfileCache={...getPreviewSellerProfile(),...JSON.parse(options.body||'{}')};
      try{sessionStorage.setItem(previewProfileKey,JSON.stringify(previewProfileCache));}catch{/* Keep changes in memory for this preview session. */}
      return previewProfileCache;
    }
  }
  if(previewRole==='admin'&&path.split('?')[0]==='/admin/sub-admins'){
    const members=getPreviewAdminSubAdmins();
    if(method==='GET')return members;
    if(method==='POST'){
      const input=JSON.parse(options.body||'{}');
      const member={id:`preview-subadmin-${Date.now()}`,email:input.email,full_name:input.email?.split('@')[0]||'Preview sub-admin',role:'sub_admin',permissions:input.permissions||[]};
      const index=members.findIndex(item=>item.email?.toLowerCase()===member.email?.toLowerCase());
      if(index>=0)members[index]=member;else members.unshift(member);
      previewAdminSubAdminsCache=members;
      try{sessionStorage.setItem(previewAdminSubAdminsKey,JSON.stringify(members));}catch{/* Keep preview access in memory for this session. */}
      return member;
    }
  }
  const previewAdminMember=path.split('?')[0].match(/^\/admin\/sub-admins\/([^/]+)$/);
  if(previewRole==='admin'&&previewAdminMember&&method==='DELETE'){
    previewAdminSubAdminsCache=getPreviewAdminSubAdmins().filter(item=>item.id!==previewAdminMember[1]);
    try{sessionStorage.setItem(previewAdminSubAdminsKey,JSON.stringify(previewAdminSubAdminsCache));}catch{/* Keep preview access in memory for this session. */}
    return null;
  }
  const previewSetting=path.split('?')[0].match(/^\/admin\/settings\/([^/]+)$/);
  if(previewRole==='admin'&&previewSetting&&method==='PUT'){
    const key=decodeURIComponent(previewSetting[1]);
    const settings=getPreviewAdminSettings();
    const value=JSON.parse(options.body||'null');
    const setting={key,value,updated_at:new Date().toISOString()};
    const index=settings.findIndex(item=>item.key===key);
    if(index>=0)settings[index]=setting;else settings.unshift(setting);
    previewAdminSettingsCache=settings;
    try{sessionStorage.setItem(previewAdminSettingsKey,JSON.stringify(settings));}catch{/* Keep preview settings in memory for this session. */}
    return setting;
  }
  if (previewRole && method === 'GET') return previewApiResponse(path);
  const { data: { session } } = await supabase.auth.getSession();
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(session ? { Authorization: `Bearer ${session.access_token}` } : {}),
      ...(options.headers || {})
    }
  });
  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    const error = new Error(result.error || `Request failed (${response.status})`);
    error.status = response.status;
    throw error;
  }
  return response.status === 204 ? null : response.json();
}
