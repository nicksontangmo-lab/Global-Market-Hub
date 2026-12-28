import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { usePreferences } from '../../context/PreferencesContext';

const tabs = [
  ['Overview', '/seller', true], ['Products', '/seller/products'], ['Add product', '/seller/products/new'],
  ['Sales', '/seller/sales'], ['Commissions', '/seller/commissions'],
  ['Business profile', '/seller/profile']
];

export default function SellerTabs({profile}) {
  const { pathname } = useLocation();
  const { language } = usePreferences();
  const fr = language === 'fr';
  const status = profile?.seller_status || 'pending';
  const canManage = status === 'active';
  const statusMessage = status === 'pending'
    ? (fr ? 'Merci pour votre inscription. Nous avons reçu les informations de votre boutique et examinons votre compte vendeur. Nous vous enverrons un message de confirmation dès que l’examen sera terminé. Vous pouvez parcourir votre espace vendeur pendant ce temps.' : 'Thanks for registering. We have received your shop details and are reviewing your seller account. We will send you a confirmation message as soon as the review is complete. You can explore your seller dashboard while you wait.')
    : status === 'rejected'
      ? (fr ? 'Votre compte vendeur n’a pas été approuvé. Votre espace vendeur est en lecture seule. Contactez l’équipe de la marketplace si vous avez besoin d’aide.' : 'Your seller application was not approved. Your seller pages are read-only. Contact the marketplace team if you need help.')
      : status === 'suspended'
        ? (fr ? 'Votre compte vendeur est suspendu. Votre espace vendeur est en lecture seule. Contactez l’équipe de la marketplace pour obtenir de l’aide.' : 'Your seller account is suspended. Your seller pages are read-only. Contact the marketplace team for help.')
        : '';
  return <>
    <nav className="dashboard-nav seller-nav structured-tabs" aria-label="Seller workspace">
      {tabs.map(([label, to, end]) => <NavLink key={to} to={to} end={end || to !== '/seller/products'} className={({isActive}) => (to === '/seller/products' ? pathname === to || /^\/seller\/products\/[^/]+\/edit$/.test(pathname) : isActive) ? 'active' : undefined}>{label}</NavLink>)}
    </nav>
    {!canManage&&<section className={`seller-review-notice${status === 'pending' ? ' seller-application-status' : ''}`} role="status" aria-live="polite">
      <span className="eyebrow">{status === 'pending' ? (fr ? 'ÉTAT DE LA DEMANDE' : 'APPLICATION STATUS') : (fr ? 'COMPTE VENDEUR' : 'SELLER ACCOUNT')}</span>
      <h2>{status === 'pending' ? (fr ? 'Votre boutique est en cours d’examen' : 'Your shop is under review') : status === 'rejected' ? (fr ? 'Compte vendeur non approuvé' : 'Seller application not approved') : (fr ? 'Compte vendeur suspendu' : 'Seller account suspended')}</h2>
      <p>{statusMessage}</p>
    </section>}
  </>;
}
