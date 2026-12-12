import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';

const tabs = [
  ['Overview', '/seller', true], ['Products', '/seller/products'], ['Add product', '/seller/products/new'],
  ['Sales', '/seller/sales'], ['Enquiries', '/seller/enquiries'], ['Commissions', '/seller/commissions'],
  ['Business profile', '/seller/profile']
];

export default function SellerTabs() {
  const { pathname } = useLocation();
  return <nav className="dashboard-nav seller-nav structured-tabs" aria-label="Seller workspace">
    {tabs.map(([label, to, end]) => <NavLink key={to} to={to} end={end || to !== '/seller/products'} className={({isActive}) => (to === '/seller/products' ? pathname === to || /^\/seller\/products\/[^/]+\/edit$/.test(pathname) : isActive) ? 'active' : undefined}>{label}</NavLink>)}
  </nav>;
}
