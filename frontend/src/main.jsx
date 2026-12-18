import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { SpeedInsights } from '@vercel/speed-insights/react';
import App from './App.jsx';
import { supabase } from './services/api';
import AppErrorBoundary from './components/common/AppErrorBoundary.jsx';
import { PreferencesProvider } from './context/PreferencesContext.jsx';
import './styles/style.css';
import './styles/polish.css';

supabase.auth.onAuthStateChange((event, session) => {
  if (event === 'PASSWORD_RECOVERY' && session) {
    try { sessionStorage.setItem('gmh-password-recovery-authorized', 'true'); } catch { /* The recovery route also watches the auth event. */ }
  }
});

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AppErrorBoundary>
      <BrowserRouter>
        <PreferencesProvider><App/><SpeedInsights /></PreferencesProvider>
      </BrowserRouter>
    </AppErrorBoundary>
  </React.StrictMode>
);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' })
      .then(registration => registration.update().catch(() => {}))
      .catch(error => console.warn('App install support could not start.', error));
  }, { once: true });
}
