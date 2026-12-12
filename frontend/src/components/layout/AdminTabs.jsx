import React from 'react';
import { NavLink } from 'react-router-dom';

const tabs = [
  ['Overview', '/admin', 'overview'], ['Sellers', '/admin/sellers', 'sellers'], ['Products', '/admin/products', 'products'],
  ['Enquiries', '/admin/enquiries', 'enquiries'], ['Sales', '/admin/sales', 'sales'], ['Commissions', '/admin/commissions', 'commissions'],
  ['Agreements', '/admin/agreements', 'commissions'], ['Reports', '/admin/reports', 'reports'],
  ['Categories', '/admin/categories', 'products'], ['Sub-admins', '/admin/sub-admins', 'root'],
  ['Settings', '/admin/settings', 'root'], ['Activity', '/admin/activity', 'root']
];

export default function AdminTabs({profile}) {
  const isAdmin = profile?.role === 'admin';
  const can = permission => isAdmin || (profile?.permissions || []).includes(permission);
  return <div className="admin-tabs-shell"><div className={`admin-role-indicator ${isAdmin?'is-main-admin':'is-sub-admin'}`}><span aria-hidden="true"/>{isAdmin?'Main administrator interface':'Sub-administrator interface'}</div><nav className="admin-tabs structured-tabs" aria-label="Administration sections">
    {tabs.filter(([, , permission]) => permission === 'overview' ? can('reports') || can('sellers') || can('products') || can('enquiries') || can('sales') || can('commissions') : permission === 'root' ? isAdmin : can(permission))
      .map(([label, to]) => <NavLink key={to} to={to} end={to === '/admin'} className={({isActive}) => isActive ? 'active' : undefined}>{label}</NavLink>)}
  </nav></div>;
}
