import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api, isApiConfigured, isSupabaseConfigured, supabase } from './services/api';
import Header from './components/layout/Header';
import Footer from './components/layout/Footer';
import AppRoutes from './routes/AppRoutes';
import NotificationList from './components/notifications/NotificationList';
import SplashIntro from './components/common/SplashIntro';
import { CartProvider } from './context/CartContext';

export default function App() {
  const { pathname, hash } = useLocation();
  const navigate = useNavigate();
  const [session, setSession] = useState(undefined);
  const [profile, setProfile] = useState(undefined);
  const [marketplaceActive, setMarketplaceActive] = useState(true);
  const trackedVisit = useRef(false);

  useEffect(() => {
    if (!hash) window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname, hash]);

  useEffect(() => {
    if (trackedVisit.current) return;
    trackedVisit.current = true;
    if (!isSupabaseConfigured || !isApiConfigured || pathname.startsWith('/admin')) return;
    const page = pathname.startsWith('/products/') ? '/products'
      : pathname.startsWith('/seller') ? '/seller'
      : ['/', '/catalogue', '/cart', '/enquiries'].includes(pathname) ? pathname : '/';
    api('/analytics/visit', { method: 'POST', body: JSON.stringify({ page }) }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let current = true;
    supabase.rpc('get_marketplace_active').then(({ data, error }) => {
      if (current && !error && typeof data === 'boolean') setMarketplaceActive(data);
    }).catch(() => {});
    return () => { current = false; };
  }, []);

  
  useEffect(() => {
    if (!isSupabaseConfigured) {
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
    let current = true;
    if (session) {
      setProfile(undefined);
      supabase.from('profiles').select('*').eq('id', session.user.id).maybeSingle()
        .then(({ data, error }) => {
          if (!current) return;
          if (error) {
            console.error('Could not load signed-in profile', error);
            setProfile(null);
          } else setProfile(data);
        }).catch(error => {
          if (!current) return;
          console.error('Could not load signed-in profile', error);
          setProfile(null);
        });
    } else setProfile(null);
    return () => { current = false; };
  }, [session]);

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
    // Clear this browser's session locally. Global sign-out requires a network
    // round trip and can leave the user signed in when Auth is unreachable.
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) throw error;
    navigate(['admin', 'sub_admin'].includes(profile?.role) ? '/admin/login' : '/seller/login', { replace: true });
  }

  return <CartProvider>
    <Header session={session} profile={profile} onLogout={logout} />
    {marketplaceActive || profile===undefined || profile?.role==='admin' || pathname.startsWith('/seller/login')
      ? <AppRoutes session={session} profile={profile} />
      : <main className="section marketplace-paused"><span className="eyebrow">GLOBAL MARKET HUB</span><h1>Marketplace temporarily unavailable</h1><p>We’re preparing the marketplace. Please check back soon.</p><a className="button" href="/seller/login">Administrator sign in</a></main>}
    {session && <NotificationList />}
    <Footer profile={profile} />
    <SplashIntro />
  </CartProvider>;
}
