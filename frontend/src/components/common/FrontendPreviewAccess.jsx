import React from 'react';
import { useNavigate } from 'react-router-dom';
import { isDemoMode } from '../../services/api';

const previewRoleKey = 'gmh-frontend-preview-role';
const interfaces = [
  { role: 'buyer', label: 'Buyer interface', path: '/buyer' },
  { role: 'seller', label: 'Seller interface', path: '/seller' },
  { role: 'admin', label: 'Admin interface', path: '/admin' }
];

export default function FrontendPreviewAccess() {
  const navigate = useNavigate();
  if (!import.meta.env.DEV || !isDemoMode) return null;

  function preview(item) {
    try { sessionStorage.setItem(previewRoleKey, item.role); } catch { /* Preview can still open in this browser session. */ }
    navigate(item.path);
  }

  return <section className="panel frontend-preview-access" aria-labelledby="preview-access-title">
    <span className="eyebrow">LOCAL DEVELOPMENT</span>
    <h3 id="preview-access-title">Preview an interface</h3>
    <p className="muted">Open a workspace without signing in. Sample data is shown and changes are not saved.</p>
    <div className="preview-access-buttons">{interfaces.map(item => <button key={item.role} className="outline" type="button" onClick={() => preview(item)}>{item.label}</button>)}</div>
  </section>;
}
