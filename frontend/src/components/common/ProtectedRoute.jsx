import React from 'react';
import { Navigate } from 'react-router-dom';
import LoadingSpinner from './LoadingSpinner';

export default function ProtectedRoute({ session, profile, allowedRoles, children }) {
  if (session === undefined) return <LoadingSpinner label="Checking your session..." />;
  if (!session) {
    const signInPath = allowedRoles?.includes('seller') ? '/seller/login'
      : allowedRoles?.some(role => role === 'admin' || role === 'sub_admin') ? '/admin/login'
        : '/catalogue';
    return <Navigate to={signInPath} replace />;
  }
  if (profile === undefined) return <LoadingSpinner label="Loading your account..." />;
  if (profile === null) return <main className="section"><p className="notice">Your account profile could not be loaded. Contact support.</p></main>;
  if (allowedRoles && !allowedRoles.includes(profile.role)) return <Navigate to="/" replace />;
  return children;
}
