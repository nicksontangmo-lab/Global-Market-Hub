import React, { useEffect, useMemo, useState } from 'react';
import { Search, Store, EyeOff, RotateCcw, Trash2, ShieldAlert } from 'lucide-react';
import { api } from '../../services/api';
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
  const [target, setTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    setLoading(true);
    try {
      setSellers(await api('/admin/sellers'));
      setMessage('');
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { load(); }, []);

  async function changeStatus(seller, status) {
    setBusy(true);
    setMessage('');
    try {
      await api(`/admin/sellers/${seller.id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
      await load();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function removeSeller() {
    if (!target) return;
    setBusy(true);
    try {
      await api(`/admin/sellers/${target.id}`, { method: 'DELETE' });
      setTarget(null);
      await load();
      setMessage(fr ? 'L’accès vendeur a été supprimé. Les annonces sont retirées et l’historique des ventes est conservé.' : 'Seller access removed. Their listings are no longer available to buyers; sales history is retained.');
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
          {seller.seller?.business_description && <small>{fr ? 'Activité : ' : 'Business: '}{seller.seller.business_description}</small>}
          {seller.seller?.address && <small>{fr ? 'Lieu : ' : 'Location: '}{seller.seller.address}</small>}
        </div></div>
        <span className={`pill status-${seller.seller_status}`}>{labels[seller.seller_status] || labels.unknown}</span>
        <div className="row-actions">{seller.seller_status === 'active'
          ? <button className="outline small" disabled={busy} onClick={() => changeStatus(seller, 'suspended')}><EyeOff size={14}/> {fr ? 'Masquer le vendeur' : 'Hide seller'}</button>
          : <>{seller.seller_status === 'pending' && <button className="outline small danger" disabled={busy} onClick={() => changeStatus(seller, 'rejected')}>{fr ? 'Refuser' : 'Reject'}</button>}<button className="outline small" disabled={busy} onClick={() => changeStatus(seller, 'active')}><RotateCcw size={14}/> {seller.seller_status === 'pending' ? (fr ? 'Approuver' : 'Approve') : (fr ? 'Réactiver' : 'Restore seller')}</button></>}
          {profile?.role === 'admin' && seller.seller_status !== 'rejected' && <button className="outline small danger" disabled={busy} onClick={() => setTarget(seller)}><Trash2 size={14}/> {fr ? 'Supprimer' : 'Remove'}</button>}
        </div>
      </article>)}
      {!loading && !message && !visible.length && <div className="seller-empty-list"><span><Search size={21}/></span><b>{fr ? 'Aucun vendeur ne correspond à ces filtres' : 'No sellers match these filters'}</b><p className="muted">{fr ? 'Essayez un autre nom ou statut.' : 'Try another name or status.'}</p></div>}
    </section>
    {target && <div className="confirm-backdrop" onMouseDown={event => { if (event.target === event.currentTarget && !busy) setTarget(null); }}><section className="confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="remove-seller-title"><span className="confirm-icon"><ShieldAlert size={22}/></span><h2 id="remove-seller-title">{fr ? 'Supprimer l’accès vendeur ?' : 'Remove seller access?'}</h2><p><strong>{target.seller?.business_name || target.full_name || target.email}</strong> {fr ? 'n’aura plus accès à son espace vendeur et ses annonces seront retirées de la marketplace. L’historique des ventes sera conservé.' : 'will no longer have a seller account and their listings will be removed from the marketplace. Existing sales records are retained for history.'}</p><div className="confirm-actions"><button className="outline" disabled={busy} onClick={() => setTarget(null)}>{fr ? 'Annuler' : 'Cancel'}</button><button className="button danger-button" disabled={busy} onClick={removeSeller}>{busy ? (fr ? 'Suppression…' : 'Removing…') : (fr ? 'Supprimer le vendeur' : 'Remove seller')}</button></div></section></div>}
  </main>;
}
