import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, Store, Eye, EyeOff, RotateCcw, Trash2, ShieldAlert, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import AdminTabs from '../../components/layout/AdminTabs';
import { usePreferences } from '../../context/PreferencesContext';

const statusLabels = {
  en: { active: 'Active', pending: 'Pending review', suspended: 'Suspended', rejected: 'Rejected', unknown: 'Unknown' },
  fr: { active: 'Actif', pending: 'En attente', suspended: 'Suspendu', rejected: 'Refusé', unknown: 'Inconnu' }
};

export default function AdminSellers({ profile }) {
  const { language } = usePreferences();
  const fr = language === 'fr';
  const [sellers, setSellers] = useState([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [actionTarget, setActionTarget] = useState(null);
  const [selectedSeller, setSelectedSeller] = useState(null);
  const [busy, setBusy] = useState(false);
  const detailsCloseRef = useRef(null);

  async function load() {
    setLoading(true);
    try {
      const { data: profiles, error: profileError } = await supabase.from('profiles')
        .select('id,full_name,email,phone,role,seller_status,created_at')
        .eq('role', 'seller').order('created_at', { ascending: false });
      if (profileError) throw profileError;
      const profileRows=profiles||[];
      const sellerResult=profileRows.length?await supabase.from('sellers').select('id,business_name,business_description,address,phone,approval_status,marketplace_visible,created_at').in('id',profileRows.map(row=>row.id)):{data:[],error:null};
      if(sellerResult.error)throw sellerResult.error;
      const sellersById=new Map((sellerResult.data||[]).map(row=>[row.id,row]));
      setSellers(profileRows.map(row=>({...row,seller:sellersById.get(row.id)||null})));
      setMessage('');
    } catch (error) {
      setMessage(`Supabase could not load seller applications: ${error.message}`);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { load(); }, []);

  useEffect(() => {
    if (!selectedSeller) return undefined;
    detailsCloseRef.current?.focus();
    const closeOnEscape = event => {
      if (event.key === 'Escape') setSelectedSeller(null);
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [selectedSeller]);

  async function performAction() {
    if (!actionTarget) return;
    setBusy(true);
    setMessage('');
    try {
      const { seller, kind, value } = actionTarget;
      const result = kind === 'visibility'
        ? await supabase.rpc('admin_set_seller_visibility', { p_user_id: seller.id, p_visible: value })
        : await supabase.rpc('admin_set_seller_status', {
          p_user_id: seller.id,
          p_status: kind === 'remove' ? 'rejected' : value,
          p_remove: kind === 'remove'
        });
      if (result.error) throw result.error;
      setActionTarget(null);
      await load();
      if (kind === 'remove') setMessage(fr
        ? 'L’accès vendeur a été supprimé. Les annonces sont retirées et l’historique des ventes est conservé.'
        : 'Seller access removed. Their listings are no longer available to buyers; sales history is retained.');
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  const visible = useMemo(() => sellers
    .filter(seller => (filter === 'all' || seller.seller_status === filter)
      && `${seller.full_name || ''} ${seller.email || ''} ${seller.phone || seller.seller?.phone || ''} ${seller.seller?.business_name || ''} ${seller.seller?.address || ''}`.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => Number(b.seller_status === 'pending') - Number(a.seller_status === 'pending')),
  [sellers, filter, query]);
  const counts = {
    all: sellers.length,
    active: sellers.filter(seller => seller.seller_status === 'active').length,
    pending: sellers.filter(seller => seller.seller_status === 'pending').length,
    suspended: sellers.filter(seller => seller.seller_status === 'suspended').length
  };
  const labels = statusLabels[language] || statusLabels.en;
  const openAction = (seller, kind, value) => setActionTarget({ seller, kind, value });

  return <main className="section admin-sellers-page">
    <div className="section-heading"><div>
      <span className="eyebrow">{fr ? 'GESTION DE LA MARKETPLACE' : 'MARKETPLACE OPERATIONS'}</span>
      <h2>{fr ? 'Gestion des vendeurs' : 'Seller management'}</h2>
      <p className="muted">{fr ? 'Examinez les demandes et profils professionnels, puis approuvez ou refusez l’accès vendeur.' : 'Review seller applications and business profiles, then approve or reject access.'}</p>
    </div></div>
    <AdminTabs profile={profile}/>
    {message && <div className="admin-load-error" role="alert"><span>{message}</span>{!loading && <button type="button" className="outline small" onClick={load}>{fr ? 'Réessayer' : 'Retry'}</button>}</div>}
    <div className="stats admin-seller-stats">
      {[[fr ? 'Tous les vendeurs' : 'All sellers', counts.all], [labels.active, counts.active], [labels.pending, counts.pending], [labels.suspended, counts.suspended]].map(([label, value]) => <article className="stat-card" key={label}><span>{label}</span><strong>{value}</strong></article>)}
    </div>
    <section className="panel admin-seller-panel">
      <div className="admin-records-heading"><div><h3><Store size={18}/> {fr ? 'Comptes vendeurs' : 'Seller accounts'}</h3><span className="muted">{loading ? (fr ? 'Chargement…' : 'Loading…') : `${visible.length} ${fr ? (visible.length === 1 ? 'compte correspondant' : 'comptes correspondants') : (visible.length === 1 ? 'matching account' : 'matching accounts')}`}</span></div>
        <div className="admin-seller-tools"><label className="admin-search"><Search size={16}/><input aria-label={fr ? 'Rechercher des vendeurs' : 'Search sellers'} placeholder={fr ? 'Nom, entreprise ou e-mail' : 'Search name, business, email'} value={query} onChange={event => setQuery(event.target.value)}/></label>
          <select aria-label={fr ? 'Filtrer les vendeurs par statut' : 'Filter sellers by status'} value={filter} onChange={event => setFilter(event.target.value)}>
            <option value="all">{fr ? 'Tous les statuts' : 'All statuses'}</option><option value="active">{labels.active}</option><option value="pending">{fr ? 'En attente' : 'Pending'}</option><option value="suspended">{labels.suspended}</option><option value="rejected">{labels.rejected}</option>
          </select>
        </div>
      </div>
      {loading && <p className="admin-load-state" role="status">{fr ? 'Chargement des demandes vendeur…' : 'Loading seller applications…'}</p>}
      {!loading && !message && visible.map(seller => <article className="admin-seller-row" key={seller.id}>
        <div className="admin-seller-identity"><span className="admin-seller-avatar">{(seller.full_name || seller.email || 'S').slice(0, 1).toUpperCase()}</span><div>
          <b>{seller.seller?.business_name || seller.full_name || (fr ? 'Compte vendeur' : 'Seller account')}</b>
          <small>{seller.full_name || (fr ? 'Nom non renseigné' : 'Name not provided')} · {seller.email}</small>
          <small>{fr ? 'Inscrit le ' : 'Joined '}{seller.created_at ? new Date(seller.created_at).toLocaleDateString(fr ? 'fr-FR' : 'en-US') : '—'}</small>
          {(seller.phone || seller.seller?.phone) && <small>WhatsApp: <a href={`https://wa.me/${String(seller.phone || seller.seller?.phone).replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer">{seller.phone || seller.seller?.phone}</a></small>}
          {seller.seller?.business_description && <small>{fr ? 'Produits/services : ' : 'Products/services: '}{seller.seller.business_description}</small>}
          {seller.seller?.address && <small>{fr ? 'Lieu : ' : 'Location: '}{seller.seller.address}</small>}
        </div></div>
        <span className={`pill status-${seller.seller_status}`}>{labels[seller.seller_status] || labels.unknown}</span>
        <div className="row-actions">
          <button type="button" className="outline small" onClick={() => setSelectedSeller(seller)}><Eye size={14}/>{fr ? 'Voir les détails' : 'View details'}</button>
          {seller.seller_status === 'active' && (seller.seller?.marketplace_visible === false
            ? <span className="muted small">{fr ? 'Le vendeur peut réactiver sa boutique' : 'Seller can reactivate their shop'}</span>
            : <button type="button" className="outline small" disabled={busy} onClick={() => openAction(seller, 'visibility', false)}><EyeOff size={14}/> {fr ? 'Masquer le vendeur' : 'Hide seller'}</button>)}
          {seller.seller_status === 'pending' && <button type="button" className="outline small danger" disabled={busy} onClick={() => openAction(seller, 'status', 'rejected')}>{fr ? 'Refuser' : 'Reject'}</button>}
          {seller.seller_status !== 'active' && seller.seller_status !== 'rejected' && <button type="button" className="outline small" disabled={busy} onClick={() => openAction(seller, 'status', 'active')}><RotateCcw size={14}/> {seller.seller_status === 'pending' ? (fr ? 'Approuver' : 'Approve') : (fr ? 'Réactiver' : 'Restore seller')}</button>}
          {profile?.role === 'admin' && seller.seller_status !== 'rejected' && <button type="button" className="outline small danger" disabled={busy} onClick={() => openAction(seller, 'remove')}><Trash2 size={14}/> {fr ? 'Supprimer' : 'Remove'}</button>}
        </div>
      </article>)}
      {!loading && !message && !visible.length && <div className="seller-empty-list"><span><Search size={21}/></span><b>{fr ? 'Aucun vendeur ne correspond à ces filtres' : 'No sellers match these filters'}</b><p className="muted">{fr ? 'Essayez un autre nom ou statut.' : 'Try another name or status.'}</p></div>}
    </section>
    {selectedSeller && <SellerDetailsDialog seller={selectedSeller} fr={fr} statusLabel={labels[selectedSeller.seller_status] || labels.unknown} closeRef={detailsCloseRef} onClose={() => setSelectedSeller(null)}/>}
    {actionTarget && <SellerActionDialog actionTarget={actionTarget} fr={fr} busy={busy} onCancel={() => setActionTarget(null)} onConfirm={performAction}/>}
  </main>;
}

function SellerDetailsDialog({ seller, fr, statusLabel, closeRef, onClose }) {
  const business = seller.seller || {};
  const phone = seller.phone || business.phone;
  const submittedAt = seller.created_at
    ? new Date(seller.created_at).toLocaleString(fr ? 'fr-FR' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' })
    : '—';
  const detail = (label, value, className = '') => <div className={`seller-detail-item${className ? ` ${className}` : ''}`} key={label}>
    <dt>{label}</dt><dd>{value || '—'}</dd>
  </div>;

  return <div className="confirm-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="confirm-dialog seller-details-dialog" role="dialog" aria-modal="true" aria-labelledby="seller-details-title" aria-describedby="seller-details-copy">
      <header className="seller-details-header">
        <div><span className="eyebrow">{fr ? 'DEMANDE DE VENDEUR' : 'SELLER APPLICATION'}</span><h2 id="seller-details-title">{business.business_name || seller.full_name || seller.email || (fr ? 'Compte vendeur' : 'Seller account')}</h2></div>
        <button ref={closeRef} type="button" className="outline small seller-details-close" onClick={onClose} aria-label={fr ? 'Fermer les détails' : 'Close seller details'}><X size={18}/></button>
      </header>
      <p id="seller-details-copy">{fr ? 'Coordonnées du compte et informations professionnelles envoyées avec la demande.' : 'Account contact and business information submitted with this application.'}</p>
      <section className="seller-details-section" aria-labelledby="seller-account-heading">
        <h3 id="seller-account-heading">{fr ? 'Compte' : 'Account'}</h3>
        <dl className="seller-details-grid">
          {detail(fr ? 'Nom complet' : 'Full name', seller.full_name)}
          {detail(fr ? 'Statut' : 'Status', statusLabel)}
          {detail(fr ? 'Adresse e-mail' : 'Email address', seller.email ? <a href={`mailto:${seller.email}`}>{seller.email}</a> : '—')}
          {detail(fr ? 'Téléphone' : 'Phone', phone ? <a href={`tel:${phone}`}>{phone}</a> : '—')}
          {detail(fr ? 'Demande reçue' : 'Application received', submittedAt)}
        </dl>
      </section>
      <section className="seller-details-section" aria-labelledby="seller-business-heading">
        <h3 id="seller-business-heading">{fr ? 'Entreprise' : 'Business'}</h3>
        <dl className="seller-details-grid">
          {detail(fr ? 'Nom de l’entreprise' : 'Business name', business.business_name)}
          {detail(fr ? 'Validation du profil' : 'Profile approval', business.approval_status)}
          {detail(fr ? 'Adresse professionnelle' : 'Business location', business.address)}
          {detail(fr ? 'Visibilité marketplace' : 'Marketplace visibility', business.marketplace_visible === false ? (fr ? 'Masquée' : 'Hidden') : business.marketplace_visible === true ? (fr ? 'Visible' : 'Visible') : '—')}
          {detail(fr ? 'Produits et services proposés' : 'Products and services offered', business.business_description, 'seller-detail-wide')}
        </dl>
      </section>
      <div className="confirm-actions"><button type="button" className="outline" onClick={onClose}>{fr ? 'Fermer' : 'Close'}</button></div>
    </section>
  </div>;
}

function SellerActionDialog({ actionTarget, fr, busy, onCancel, onConfirm }) {
  const { seller, kind, value } = actionTarget;
  const name = seller.seller?.business_name || seller.full_name || seller.email;
  const copy = kind === 'remove'
    ? (fr ? 'n’aura plus accès à son espace vendeur et ses annonces seront retirées. L’historique des ventes sera conservé.' : 'will lose seller access and their listings will be removed. Existing sales records are retained.')
    : kind === 'visibility'
      ? (fr ? 'sera masqué de la marketplace. Le vendeur pourra réactiver sa boutique depuis son espace vendeur.' : 'will be hidden from the marketplace. The seller can reactivate their shop from their seller dashboard.')
      : value === 'active'
        ? seller.seller_status === 'pending'
          ? (fr ? 'sera approuvé et pourra accéder à son espace vendeur pour publier selon les règles de la marketplace.' : 'will be approved and can access the seller dashboard to publish under marketplace rules.')
          : (fr ? 'pourra accéder à nouveau à son espace vendeur et publier selon les règles de la marketplace.' : 'will regain seller access and can publish under marketplace rules.')
        : (fr ? 'ne pourra plus publier de produits sur la marketplace.' : 'will not be able to publish products on the marketplace.');
  const title = kind === 'remove' ? (fr ? 'Supprimer l’accès vendeur ?' : 'Remove seller access?')
    : kind === 'visibility' ? (fr ? 'Masquer cette boutique ?' : 'Hide this seller?')
      : value === 'active' && seller.seller_status === 'pending' ? (fr ? 'Approuver cette demande ?' : 'Approve this application?')
        : value === 'active' ? (fr ? 'Réactiver ce vendeur ?' : 'Reactivate this seller?')
        : (fr ? 'Refuser cette demande ?' : 'Reject this application?');
  const confirmLabel = kind === 'remove' ? (fr ? 'Supprimer le vendeur' : 'Remove seller')
    : kind === 'visibility' ? (fr ? 'Masquer le vendeur' : 'Hide seller')
      : value === 'active' && seller.seller_status === 'pending' ? (fr ? 'Approuver le vendeur' : 'Approve seller')
        : value === 'active' ? (fr ? 'Réactiver le vendeur' : 'Reactivate seller')
        : (fr ? 'Refuser la demande' : 'Reject application');
  return <div className="confirm-backdrop" onMouseDown={event => { if (event.target === event.currentTarget && !busy) onCancel(); }}>
    <section className="confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="seller-action-title" aria-describedby="seller-action-copy">
      <span className="confirm-icon"><ShieldAlert size={22}/></span><h2 id="seller-action-title">{title}</h2>
      <p id="seller-action-copy"><strong>{name}</strong> {copy}</p>
      <div className="confirm-actions"><button type="button" className="outline" disabled={busy} onClick={onCancel}>{fr ? 'Annuler' : 'Cancel'}</button><button type="button" className={`button${kind === 'remove' || value === 'rejected' ? ' danger-button' : ''}`} disabled={busy} onClick={onConfirm}>{busy ? (fr ? 'Enregistrement…' : 'Saving…') : confirmLabel}</button></div>
    </section>
  </div>;
}
