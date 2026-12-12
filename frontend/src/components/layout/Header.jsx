import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Globe2, LogOut, Menu, Moon, Sun, X } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { usePreferences } from '../../context/PreferencesContext';
import InstallAppButton from './InstallAppButton';

export default function Header({ session, profile, onLogout }) {
  const { itemCount } = useCart();
  const { language, setLanguage, mode, setMode } = usePreferences();
  const [menuOpen, setMenuOpen] = useState(false);
  const [logoutBusy, setLogoutBusy] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  const menuRef = useRef(null);
  const toggleRef = useRef(null);
  const fr = language === 'fr';
  async function handleLogout() {
    if (logoutBusy) return;
    setLogoutBusy(true);
    setLogoutError('');
    try { await onLogout(); }
    catch { setLogoutError(fr ? 'La déconnexion a échoué. Réessayez.' : 'Sign out failed. Please try again.'); }
    finally { setLogoutBusy(false); }
  }
  useEffect(() => {
    if (!menuOpen) return undefined;
    const closeWhenOutside = event => {
      const target = event.target;
      if (target instanceof Node && (menuRef.current?.contains(target) || toggleRef.current?.contains(target))) return;
      setMenuOpen(false);
    };
    const closeOnEscape = event => { if (event.key === 'Escape') setMenuOpen(false); };
    document.addEventListener('pointerdown', closeWhenOutside);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeWhenOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [menuOpen]);
  return <header className="site-header">
    <Link className="brand" to="/" aria-label="Global Market Hub home" onClick={() => setMenuOpen(false)}><img className="brand-logo" src={mode==='dark'?'/logo-dark.svg':'/logo.svg'} alt="Global Market Hub" width="620" height="160" fetchPriority="high"/></Link>
    <button ref={toggleRef} className="mobile-menu-toggle" type="button" aria-label={menuOpen ? (fr ? 'Fermer le menu' : 'Close navigation') : (fr ? 'Ouvrir le menu' : 'Open navigation')} aria-expanded={menuOpen} aria-controls="primary-navigation" onClick={() => setMenuOpen(open => !open)}>{menuOpen ? <X size={20}/> : <Menu size={20}/>}</button>
    <nav ref={menuRef} id="primary-navigation" className={`primary-nav${menuOpen ? ' is-open' : ''}`} onClick={event => { if(event.target.closest('a'))setMenuOpen(false); }}><Link to="/catalogue">Marketplace</Link><Link to="/enquiries">{fr ? 'Demandes' : 'Enquiries'}</Link>{profile?.role === 'buyer' && <Link to="/buyer">{fr ? 'Mon compte' : 'My account'}</Link>}{profile?.role === 'seller' && <Link to="/seller">{fr ? 'Espace vendeur' : 'Seller space'}</Link>}{['admin','sub_admin'].includes(profile?.role) && <Link to="/admin">{fr ? 'Administration' : 'Administration'}</Link>}{!session&&<Link to="/seller/register">{fr ? 'Devenir vendeur' : 'Become a seller'}</Link>}
      <div className="preference-controls"><label className="preference-select"><Globe2 size={15}/><select aria-label={fr ? 'Choisir la langue' : 'Choose language'} value={language} onChange={event=>{setLanguage(event.target.value);setMenuOpen(false);}}><option value="en">EN</option><option value="fr">FR</option></select></label><label className="preference-select mode-select">{mode==='dark'?<Moon size={15}/>:<Sun size={15}/>}<select aria-label={fr ? 'Choisir le thème' : 'Choose light or dark mode'} value={mode} onChange={event=>{setMode(event.target.value);setMenuOpen(false);}}><option value="light">{fr ? 'Clair' : 'Light'}</option><option value="dark">{fr ? 'Sombre' : 'Dark'}</option></select></label></div><InstallAppButton/>
    </nav>
    <div className="head-actions"><Link className="outline small cart-link" to="/cart">Cart <span className="cart-count">{itemCount}</span></Link>{session ? <><span className="user-label">{profile?.full_name || session.user.email}</span><button type="button" className="outline small sign-out-button" onClick={handleLogout} disabled={logoutBusy} aria-label={logoutBusy ? (fr ? 'Déconnexion en cours' : 'Signing out') : (fr ? 'Déconnexion' : 'Sign out')} title={fr ? 'Déconnexion' : 'Sign out'}><LogOut size={16} aria-hidden="true"/><span className="sign-out-label">{logoutBusy ? (fr ? 'Déconnexion…' : 'Signing out…') : (fr ? 'Déconnexion' : 'Sign out')}</span></button>{logoutError&&<span className="sign-out-error" role="alert">{logoutError}</span>}</> : <Link className="button small" to="/account">{fr ? 'Connexion' : 'Sign in'}</Link>}</div>
  </header>;
}
