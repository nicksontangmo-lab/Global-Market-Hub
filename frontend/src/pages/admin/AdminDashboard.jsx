import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, MessageCircle, Package, UserPlus } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import AdminTabs from '../../components/layout/AdminTabs';
import { usePreferences } from '../../context/PreferencesContext';
import { categoryLabel } from '../../services/categoryLabels';

export default function AdminDashboard({ profile }) {
  const { language } = usePreferences();
  const fr = language === 'fr';
  const [data, setData] = useState(null);
  const [products, setProducts] = useState([]);
  const [workspaceCounts, setWorkspaceCounts] = useState([]);
  const [message, setMessage] = useState('');
  const isAdmin = profile?.role === 'admin';
  const permissions = profile?.permissions || [];
  const canReports = isAdmin || permissions.includes('reports');
  const canProducts = isAdmin || permissions.includes('products');
  const canSellers = isAdmin || permissions.includes('sellers');
  const canEnquiries = isAdmin || permissions.includes('enquiries');
  const canSales = isAdmin || permissions.includes('sales');
  const canCommissions = isAdmin || permissions.includes('commissions');

  useEffect(() => {
    if (!profile) return;
    let current = true;
    setMessage('');
    setWorkspaceCounts([]);
    async function load(){
      try{
        const [overview,recentOrders,productRows]=await Promise.all([
          canReports?supabase.rpc('admin_dashboard_summary'):Promise.resolve({data:null,error:null}),
          !canReports&&isAdmin?supabase.from('enquiries').select('id,buyer_name,buyer_phone,quantity,message,status,created_at,product:products(name)').order('created_at',{ascending:false}).limit(8):Promise.resolve({data:[],error:null}),
          canProducts?supabase.from('products').select('*, seller:profiles(full_name)').order('created_at',{ascending:false}):Promise.resolve({data:[],error:null})
        ]);
        for(const result of [overview,recentOrders,productRows])if(result.error)throw result.error;
        if(!current)return;
        setData(canReports?overview.data:{pendingSellerCount:0,recentOrders:recentOrders.data||[]});
        setProducts(productRows.data||[]);
        if(!canReports){const sections=[['Sellers',canSellers,'profiles','role','seller'],['Enquiries',canEnquiries,'enquiries',null,null],['Sales',canSales,'sales',null,null],['Commissions',canCommissions,'commissions',null,null]];const results=await Promise.all(sections.filter(row=>row[1]).map(async([label,allowed,table,column,value])=>{let query=supabase.from(table).select('id',{count:'exact',head:true});if(column)query=query.eq(column,value);const result=await query; if(result.error)throw result.error;return {label,count:result.count||0};}));if(current)setWorkspaceCounts(results);}
        setMessage('');
      }catch(error){if(current)setMessage(`Supabase could not load the admin dashboard: ${error.message}`);}
    }
    load();
    return () => { current = false; };
  }, [profile, canReports, canProducts, canSellers, canEnquiries, canSales, canCommissions]);

  function can(permission) { return isAdmin || permissions.includes(permission); }

  return <main className="section">
    <div className="section-heading">
      <div><span className="eyebrow">CONTROL CENTRE</span><h2>Administration</h2></div>
      <div className="admin-dashboard-heading-actions">
        <span className={`admin-role-indicator${isAdmin ? '' : ' is-sub-admin'}`}><span aria-hidden="true"/>{isAdmin ? 'Main admin' : 'Sub-admin'}</span>
        {isAdmin && <Link className="button small" to="/admin/sub-admins"><UserPlus size={15}/> Add sub-admin</Link>}
      </div>
    </div>
    <div className="admin-dashboard-layout">
      <AdminTabs profile={profile}/>
      <section className="admin-dashboard-content">
        {message && <p className="notice">{message}</p>}
        {(data || canProducts || workspaceCounts.length > 0) && <div className="stats">{(data
          ? [['Sellers', data.sellerCount], ['Products', data.productCount], ['Unpaid commissions', data.unpaidCommissionCount], ['New enquiries', data.newEnquiryCount], ['Confirmed sales', data.salesCount], ['Sales value', Number(data.salesTotal).toLocaleString()]]
          : [...(canProducts ? [['Products', products.length]] : []), ...workspaceCounts.map(result => [result.label, result.count])]).map(([label, value]) => <div className="stat" key={label}><small>{label}</small><strong>{value}</strong></div>)}</div>}
        {can('sellers')&&data?.pendingSellerCount>0&&<section className="panel seller-approval-callout"><div><span className="eyebrow">{fr?'DEMANDES DE VENDEURS':'SELLER APPLICATIONS'}</span><h2>{fr?`${data.pendingSellerCount} demande${data.pendingSellerCount===1?'':'s'} vendeur en attente d’examen`:`${data.pendingSellerCount} seller ${data.pendingSellerCount===1?'application':'applications'} waiting for review`}</h2><p className="muted">{fr?'Examinez les coordonnées et le profil de l’entreprise, puis approuvez ou refusez l’accès vendeur.':'Review the applicant’s contact and business profile, then approve or reject seller access.'}</p></div><Link className="button" to="/admin/sellers">{fr?'Examiner les demandes':'Review applications'} <ArrowUpRight size={16}/></Link></section>}
        {isAdmin && <section className="panel admin-orders-panel"><div className="admin-product-overview-heading"><div><span className="eyebrow">BUYER REQUESTS</span><h2>Recent order details</h2></div><Link className="outline small" to="/admin/enquiries">Open order inbox <ArrowUpRight size={15}/></Link></div>{(data?.recentOrders||[]).map(order=><article className="admin-order-card" key={order.id}><div><b>{order.buyer_name} · {order.product?.name||'Product unavailable'}</b><small>Quantity: {order.quantity} · {new Date(order.created_at).toLocaleString()} · {order.status}</small><p>{order.message}</p></div>{order.buyer_phone?<a className="button small" href={`https://wa.me/${String(order.buyer_phone).replace(/\D/g,'')}`} target="_blank" rel="noopener noreferrer">WhatsApp {order.buyer_phone}</a>:<span className="muted">No WhatsApp number</span>}</article>)}{!data?.recentOrders?.length&&<p className="muted">No recent order requests.</p>}</section>}
        {canProducts && <section className="panel admin-product-overview">
          <div className="admin-product-overview-heading">
            <div><span className="eyebrow">CATALOGUE</span><h2>Product overview</h2><p className="muted">Review recent listings and their publishing status.</p></div>
            <Link className="outline small" to="/admin/products">Manage products <ArrowUpRight size={15}/></Link>
          </div>
          <div className="admin-product-grid">
            {products.slice(0, 4).map(product => <article className="admin-product-card" key={product.id}>
              <div className="admin-product-image">{(product.image_url || product.images?.[0]) ? <img src={product.image_url || product.images[0]} alt=""/> : <Package size={25}/>}</div>
              <div className="admin-product-card-body"><div className="admin-product-card-title"><h3>{product.name}</h3><span className={`pill status-${product.status}`}>{product.status}</span></div>
                <p>{categoryLabel(product.category || 'Uncategorized',language)} · {product.seller?.full_name || 'Seller'}</p><strong>{Number(product.price || 0).toLocaleString()} {product.currency || 'XAF'}</strong>
              </div>
            </article>)}
            {!products.length && <p className="muted admin-product-empty">No product listings are available yet.</p>}
          </div>
        </section>}
        {isAdmin && <section className="panel admin-support-card"><div className="admin-support-icon"><MessageCircle size={20}/></div>
          <div><span className="eyebrow">SUPPORT CONTACT</span><h3>Global Market Hub on WhatsApp</h3><p className="muted">WhatsApp: <a href="https://wa.me/237696614032" target="_blank" rel="noreferrer">+237 696 614 032</a></p></div>
          <a className="button small" href="https://wa.me/237696614032" target="_blank" rel="noreferrer">Contact support</a>
        </section>}
        {!canReports && !can('sellers') && !can('products') && !can('enquiries') && !can('sales') && !can('commissions') && <div className="panel"><p>Your account has no assigned administration permissions. Contact the main administrator.</p></div>}
      </section>
    </div>
  </main>;
}
