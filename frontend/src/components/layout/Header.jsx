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
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const menuRef = useRef(null);
  const toggleRef = useRef(null);
  const logoutCancelRef = useRef(null);
  const fr = language === 'fr';
  async function handleLogout() {
    if (logoutBusy) return;
    setLogoutBusy(true);
    setLogoutError('');
    try { await onLogout(); return true; }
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
  useEffect(() => {
    if (!logoutConfirmOpen) return undefined;
    logoutCancelRef.current?.focus();
    const closeOnEscape = event => { if (event.key === 'Escape' && !logoutBusy) setLogoutConfirmOpen(false); };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [logoutConfirmOpen, logoutBusy]);
  return <>
  <header className="site-header">
    <Link className="brand" to="/" aria-label="Global Market Hub home" onClick={() => setMenuOpen(false)}><img className="brand-logo" src={mode==='dark'?'/logo-dark.svg':'/logo.svg'} alt="Global Market Hub" width="620" height="160" fetchPriority="high"/></Link>
    <button ref={toggleRef} className="mobile-menu-toggle" type="button" aria-label={menuOpen ? (fr ? 'Fermer le menu' : 'Close navigation') : (fr ? 'Ouvrir le menu' : 'Open navigation')} aria-expanded={menuOpen} aria-controls="primary-navigation" onClick={() => setMenuOpen(open => !open)}>{menuOpen ? <X size={20}/> : <Menu size={20}/>}</button>
    <nav ref={menuRef} id="primary-navigation" className={`primary-nav${menuOpen ? ' is-open' : ''}`} onClick={event => { if(event.target.closest('a'))setMenuOpen(false); }}><Link to="/catalogue">Marketplace</Link><Link to="/enquiries">{fr ? 'Demandes' : 'Enquiries'}</Link>{profile?.role === 'seller' && <Link to="/seller">{fr ? 'Espace vendeur' : 'Seller space'}</Link>}{['admin','sub_admin'].includes(profile?.role) && <Link to="/admin">Administration</Link>}{!session&&<Link to="/seller/register">{fr ? 'Devenir vendeur' : 'Become a seller'}</Link>}
      <div className="preference-controls"><label className="preference-select"><Globe2 size={15}/><select aria-label={fr ? 'Choisir la langue' : 'Choose language'} value={language} onChange={event=>{setLanguage(event.target.value);setMenuOpen(false);}}><option value="en">EN</option><option value="fr">FR</option></select></label><label className="preference-select mode-select">{mode==='dark'?<Moon size={15}/>:<Sun size={15}/>}<select aria-label={fr ? 'Choisir le thème' : 'Choose light or dark mode'} value={mode} onChange={event=>{setMode(event.target.value);setMenuOpen(false);}}><option value="light">{fr ? 'Clair' : 'Light'}</option><option value="dark">{fr ? 'Sombre' : 'Dark'}</option></select></label></div><InstallAppButton/>
    </nav>
    <div className="head-actions">{!['admin','sub_admin'].includes(profile?.role)&&<Link className="outline small cart-link" to="/cart">Cart <span className="cart-count">{itemCount}</span></Link>}{session ? <>{profile?.full_name&&<span className="user-label">{profile.full_name}</span>}<button type="button" className="outline small sign-out-button" onClick={()=>{setLogoutError('');setLogoutConfirmOpen(true);}} disabled={logoutBusy} aria-label={logoutBusy ? (fr ? 'Déconnexion en cours' : 'Signing out') : (fr ? 'Déconnexion' : 'Sign out')} title={fr ? 'Déconnexion' : 'Sign out'}><LogOut size={16} aria-hidden="true"/><span className="sign-out-label">{logoutBusy ? (fr ? 'Déconnexion…' : 'Signing out…') : (fr ? 'Déconnexion' : 'Sign out')}</span></button>{logoutError&&<span className="sign-out-error" role="alert">{logoutError}</span>}</> : <Link className="button small seller-signin-link" to="/seller/login" aria-label={fr ? 'Connexion vendeur' : 'Seller sign in'}><span className="seller-signin-full">{fr ? 'Connexion vendeur' : 'Seller sign in'}</span><span className="seller-signin-compact">{fr ? 'Connexion' : 'Sign in'}</span></Link>}</div>
  </header>
  {logoutConfirmOpen&&<div className="confirm-backdrop" onMouseDown={event=>{if(event.target===event.currentTarget&&!logoutBusy)setLogoutConfirmOpen(false);}}><section className="confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="signout-title" aria-describedby="signout-copy"><h2 id="signout-title">{fr?'Se déconnecter ?':'Sign out?'}</h2><p id="signout-copy">{fr?'Voulez-vous vraiment vous déconnecter de votre compte ?':'Are you sure you want to sign out of your account?'}</p>{logoutError&&<p className="sign-out-error" role="alert">{logoutError}</p>}<div className="confirm-actions"><button ref={logoutCancelRef} type="button" className="outline" disabled={logoutBusy} onClick={()=>setLogoutConfirmOpen(false)}>{fr?'Annuler':'Cancel'}</button><button type="button" className="button" disabled={logoutBusy} onClick={async()=>{const ok=await handleLogout();if(ok)setLogoutConfirmOpen(false);}}>{logoutBusy?(fr?'Déconnexion…':'Signing out…'):(fr?'Se déconnecter':'Sign out')}</button></div></section></div>}
  </>;
}
