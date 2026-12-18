import React, { useEffect, useMemo, useState } from 'react';
import { Search, Store, EyeOff, RotateCcw, Trash2, ShieldAlert } from 'lucide-react';
import { api } from '../../services/api';
import AdminTabs from '../../components/layout/AdminTabs';

export default function AdminSellers({ profile }) {
  const [sellers, setSellers] = useState([]);
  const [message, setMessage] = useState('');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [target, setTarget] = useState(null);
  const [busy, setBusy] = useState(false);
  async function load() { try { setSellers(await api('/admin/sellers')); setMessage(''); } catch (error) { setMessage(error.message); } }
  useEffect(() => { load(); }, []);
  async function changeStatus(seller, status) { try { await api(`/admin/sellers/${seller.id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }); await load(); } catch (error) { setMessage(error.message); } }
  async function removeSeller() { if (!target) return; setBusy(true); try { await api(`/admin/sellers/${target.id}`, { method: 'DELETE' }); setTarget(null); setMessage('Seller access removed. Their listings are no longer available to buyers; sales history is retained.'); await load(); } catch (error) { setMessage(error.message); } finally { setBusy(false); } }
  const visible = useMemo(() => sellers.filter(s => (filter === 'all' || s.seller_status === filter) && `${s.full_name||''} ${s.email||''} ${s.phone||s.seller?.phone||''} ${s.seller?.business_name||''} ${s.seller?.address||''}`.toLowerCase().includes(query.toLowerCase())).sort((a,b)=>Number(b.seller_status==='pending')-Number(a.seller_status==='pending')), [sellers, filter, query]);
  const counts = { all: sellers.length, active: sellers.filter(s=>s.seller_status==='active').length, pending: sellers.filter(s=>s.seller_status==='pending').length, suspended: sellers.filter(s=>s.seller_status==='suspended').length };
  return <main className="section admin-sellers-page"><div className="section-heading"><div><span className="eyebrow">MARKETPLACE OPERATIONS</span><h2>Seller management</h2><p className="muted">Review seller applications and business profiles, then approve or reject access.</p></div></div>
    <AdminTabs profile={profile}/>{message&&<p className="notice" role="status">{message}</p>}
    <div className="stats admin-seller-stats">{[['All sellers',counts.all],['Active',counts.active],['Pending review',counts.pending],['Suspended',counts.suspended]].map(([label,value])=><article className="stat-card" key={label}><span>{label}</span><strong>{value}</strong></article>)}</div>
    <section className="panel admin-seller-panel"><div className="admin-records-heading"><div><h3><Store size={18}/> Seller accounts</h3><span className="muted">{visible.length} matching {visible.length===1?'account':'accounts'}</span></div><div className="admin-seller-tools"><label className="admin-search"><Search size={16}/><input aria-label="Search sellers" placeholder="Search name, business, email" value={query} onChange={e=>setQuery(e.target.value)}/></label><select aria-label="Filter sellers by status" value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All statuses</option><option value="active">Active</option><option value="pending">Pending</option><option value="suspended">Suspended</option><option value="rejected">Rejected</option></select></div></div>
      {visible.map(seller=><article className="admin-seller-row" key={seller.id}>
        <div className="admin-seller-identity"><span className="admin-seller-avatar">{(seller.full_name||seller.email||'S').slice(0,1).toUpperCase()}</span><div><b>{seller.seller?.business_name||seller.full_name||'Seller account'}</b><small>{seller.full_name||'Name not provided'} · {seller.email}</small><small>Joined {seller.created_at?new Date(seller.created_at).toLocaleDateString():'—'}</small>{(seller.phone||seller.seller?.phone)&&<small>WhatsApp: <a href={`https://wa.me/${String(seller.phone||seller.seller?.phone).replace(/\D/g,'')}`} target="_blank" rel="noopener noreferrer">{seller.phone||seller.seller?.phone}</a></small>}{seller.seller?.business_description&&<small>Business: {seller.seller.business_description}</small>}{seller.seller?.address&&<small>Location: {seller.seller.address}</small>}</div></div>
        <span className={`pill status-${seller.seller_status}`}>{seller.seller_status||'unknown'}</span>
        <div className="row-actions">{seller.seller_status==='active'?<button className="outline small" onClick={()=>changeStatus(seller,'suspended')}><EyeOff size={14}/> Hide seller</button>:<>{seller.seller_status==='pending'&&<button className="outline small danger" onClick={()=>changeStatus(seller,'rejected')}>Reject</button>}<button className="outline small" onClick={()=>changeStatus(seller,'active')}><RotateCcw size={14}/> {seller.seller_status==='pending'?'Approve':'Restore seller'}</button></>}{profile?.role==='admin'&&seller.seller_status!=='rejected'&&<button className="outline small danger" onClick={()=>setTarget(seller)}><Trash2 size={14}/> Remove</button>}</div>
      </article>)}
      {!visible.length&&<div className="seller-empty-list"><span><Search size={21}/></span><b>No sellers match these filters</b><p className="muted">Try another name or status.</p></div>}
    </section>
    {target&&<div className="confirm-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget&&!busy)setTarget(null)}}><section className="confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="remove-seller-title"><span className="confirm-icon"><ShieldAlert size={22}/></span><h2 id="remove-seller-title">Remove seller access?</h2><p><strong>{target.seller?.business_name||target.full_name||target.email}</strong> will no longer have a seller account and their listings will be removed from the marketplace. Existing sales records are retained for history.</p><div className="confirm-actions"><button className="outline" disabled={busy} onClick={()=>setTarget(null)}>Cancel</button><button className="button danger-button" disabled={busy} onClick={removeSeller}>{busy?'Removing…':'Remove seller'}</button></div></section></div>}
  </main>;
}
