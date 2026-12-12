import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api, isDemoMode, supabase } from './services/api';
import Header from './components/layout/Header';
import Footer from './components/layout/Footer';
import AppRoutes from './routes/AppRoutes';
import NotificationList from './components/notifications/NotificationList';
import SplashIntro from './components/common/SplashIntro';
import { CartProvider } from './context/CartContext';
import { usePreferences } from './context/PreferencesContext';

export default function App() {
  const { pathname, hash } = useLocation();
  const navigate = useNavigate();
  const { language } = usePreferences();
  const [session, setSession] = useState(undefined);
  const [profile, setProfile] = useState(undefined);
  const [adminPreview, setAdminPreview] = useState(null);
  const trackedVisit = useRef(false);

  useEffect(() => {
    if (!hash) window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname, hash]);

  useEffect(() => {
    if (trackedVisit.current) return;
    trackedVisit.current = true;
    if (isDemoMode || pathname.startsWith('/admin')) return;
    const page = pathname.startsWith('/products/') ? '/products'
      : pathname.startsWith('/seller') ? '/seller'
      : ['/', '/catalogue', '/account', '/cart', '/enquiries'].includes(pathname) ? pathname : '/';
    api('/analytics/visit', { method: 'POST', body: JSON.stringify({ page }) }).catch(() => {});
  }, []);

  useEffect(() => {
    if (isDemoMode) {
      setSession(null);
      return;
    }
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, current) => setSession(current));
    supabase.auth.getSession()
      .then(({ data }) => setSession(data.session))
      .catch(error => {
        console.error('Could not restore the sign-in session', error);
        setSession(null);
      });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session) {
      setProfile(undefined);
      supabase.from('profiles').select('*').eq('id', session.user.id).maybeSingle()
        .then(({ data, error }) => {
          if (error) {
            console.error('Could not load signed-in profile', error);
            setProfile(null);
          } else setProfile(data);
        });
    } else setProfile(null);
  }, [session]);

  useEffect(() => {
    if (profile?.role !== 'admin') {
      setAdminPreview(null);
      return;
    }
    try { setAdminPreview(JSON.parse(sessionStorage.getItem('gmh-admin-subadmin-preview') || 'null')); }
    catch { setAdminPreview(null); }
  }, [profile, pathname]);

  useEffect(() => {
    let robots = document.querySelector('meta[name="robots"]');
    const created = !robots;
    if (!robots) {
      robots = document.createElement('meta');
      robots.name = 'robots';
      document.head.appendChild(robots);
    }
    robots.content = pathname.startsWith('/admin') ? 'noindex, nofollow' : 'index, follow';
    return () => { if (created) robots.remove(); };
  }, [pathname]);

  async function logout() {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    try { sessionStorage.removeItem('gmh-admin-subadmin-preview'); } catch { /* Nothing to clear. */ }
    setAdminPreview(null);
    navigate('/account', { replace: true });
  }

  const visibleProfile = profile?.role === 'admin' && adminPreview
    ? { ...profile, role: 'sub_admin', permissions: adminPreview.permissions || [], full_name: adminPreview.full_name || adminPreview.email }
    : profile;

  function stopAdminPreview() {
    try { sessionStorage.removeItem('gmh-admin-subadmin-preview'); } catch { /* Nothing to clear. */ }
    setAdminPreview(null);
  }

  return <CartProvider>
    {adminPreview && profile?.role === 'admin' && <div className="admin-preview-banner">
      <span>{language === 'fr' ? `Aperçu du tableau de bord du sous-administrateur · ${adminPreview.email}` : `Sub-admin dashboard preview · ${adminPreview.email}`}</span>
      <button type="button" onClick={stopAdminPreview}>{language === 'fr' ? 'Retour à l’administration principale' : 'Return to main admin'}</button>
    </div>}
    <Header session={session} profile={visibleProfile} onLogout={logout} />
    <AppRoutes session={session} profile={visibleProfile} />
    {session && <NotificationList />}
    <Footer />
    <SplashIntro />
  </CartProvider>;
}
