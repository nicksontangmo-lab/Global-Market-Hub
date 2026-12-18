import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';

const tabs = [
  ['Overview', '/seller', true], ['Products', '/seller/products'], ['Add product', '/seller/products/new'],
  ['Sales', '/seller/sales'], ['Enquiries', '/seller/enquiries'], ['Commissions', '/seller/commissions'],
  ['Business profile', '/seller/profile']
];

export default function SellerTabs({profile}) {
  const { pathname } = useLocation();
  const status = profile?.seller_status || 'pending';
  const canManage = status === 'active';
  const statusMessage = status === 'pending'
    ? 'Your seller account is being reviewed. You can browse every seller section, but you cannot submit or change information until an admin approves your account.'
    : status === 'rejected'
      ? 'Your seller application was not approved. Your seller pages are read-only. Contact the marketplace team if you need help.'
      : status === 'suspended'
        ? 'Your seller account is suspended. Your seller pages are read-only. Contact the marketplace team for help.'
        : '';
  return <>
    <nav className="dashboard-nav seller-nav structured-tabs" aria-label="Seller workspace">
      {tabs.map(([label, to, end]) => <NavLink key={to} to={to} end={end || to !== '/seller/products'} className={({isActive}) => (to === '/seller/products' ? pathname === to || /^\/seller\/products\/[^/]+\/edit$/.test(pathname) : isActive) ? 'active' : undefined}>{label}</NavLink>)}
    </nav>
    {!canManage&&<p className="notice seller-review-notice" role="status">{statusMessage}</p>}
  </>;
}
