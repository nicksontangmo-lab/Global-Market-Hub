import React from 'react';
import { cloneElement, useState } from 'react';
import { Navigate } from 'react-router-dom';
import LoadingSpinner from './LoadingSpinner';
import { isDemoMode } from '../../services/api';

const previewRoleKey = 'gmh-frontend-preview-role';
const previewPermissionsKey = 'gmh-frontend-preview-permissions';
const previewEnabled = import.meta.env.DEV && isDemoMode;

export default function ProtectedRoute({ session, profile, allowedRoles, children }) {
  const [previewRole, setPreviewRole] = useState(() => {
    if (!previewEnabled) return null;
    try { return sessionStorage.getItem(previewRoleKey); } catch { return null; }
  });
  if (previewEnabled && allowedRoles?.includes(previewRole)) {
    let permissions=['sellers','products','enquiries','sales','commissions','reports'];
    if(previewRole==='sub_admin'){
      try{permissions=JSON.parse(sessionStorage.getItem(previewPermissionsKey)||'[]');}catch{permissions=[];}
    }
    const demoProfile = { role: previewRole, permissions, full_name: 'Frontend preview', seller_status: 'active' };
    const demoSession = { user: { id: 'frontend-preview', email: `${previewRole}@preview.local`, user_metadata: { full_name: 'Frontend preview' } } };
    return <>
      <div className="preview-toolbar"><span>Local frontend preview · {previewRole} · sample data, not saved</span><button type="button" onClick={() => { try { sessionStorage.removeItem(previewRoleKey);sessionStorage.removeItem(previewPermissionsKey); } catch { /* Nothing to clear. */ } setPreviewRole(null); window.location.assign('/account'); }}>Exit preview</button></div>
      {React.isValidElement(children) ? cloneElement(children, { session: demoSession, profile: demoProfile }) : children}
    </>;
  }
  if (session === undefined) return <LoadingSpinner label="Checking your session..." />;
  if (!session) return <Navigate to="/account" replace />;
  if (profile === undefined) return <LoadingSpinner label="Loading your account..." />;
  if (profile === null) return <main className="section"><p className="notice">Your account profile could not be loaded. Contact support.</p></main>;
  if (allowedRoles && !allowedRoles.includes(profile.role)) return <Navigate to="/" replace />;
  return children;
}
