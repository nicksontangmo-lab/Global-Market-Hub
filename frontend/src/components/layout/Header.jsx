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
  const cancelLogoutRef = useRef(null);
  const logoutDialogRef = useRef(null);
  const logoutBusyRef = useRef(false);
  logoutBusyRef.current = logoutBusy;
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
  useEffect(() => {
    if (!logoutConfirmOpen) return undefined;
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    cancelLogoutRef.current?.focus();
    const handleDialogKeys = event => {
      if (event.key === 'Escape' && !logoutBusyRef.current) setLogoutConfirmOpen(false);
      if (event.key === 'Tab') {
        const buttons = [...(logoutDialogRef.current?.querySelectorAll('button:not(:disabled)') || [])];
        if (buttons.length < 2) return;
        if (event.shiftKey && document.activeElement === buttons[0]) { event.preventDefault(); buttons.at(-1).focus(); }
        else if (!event.shiftKey && document.activeElement === buttons.at(-1)) { event.preventDefault(); buttons[0].focus(); }
      }
    };
    document.addEventListener('keydown', handleDialogKeys);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleDialogKeys);
      previousFocus?.focus?.();
    };
  }, [logoutConfirmOpen]);
  return <>
  <header className="site-header">
    <Link className="brand" to="/" aria-label="Global Market Hub home" onClick={() => setMenuOpen(false)}><img className="brand-logo" src={mode==='dark'?'/logo-dark.svg':'/logo.svg'} alt="Global Market Hub" width="620" height="160" fetchPriority="high"/></Link>
    <button ref={toggleRef} className="mobile-menu-toggle" type="button" aria-label={menuOpen ? (fr ? 'Fermer le menu' : 'Close navigation') : (fr ? 'Ouvrir le menu' : 'Open navigation')} aria-expanded={menuOpen} aria-controls="primary-navigation" onClick={() => setMenuOpen(open => !open)}>{menuOpen ? <X size={20}/> : <Menu size={20}/>}</button>
    <nav ref={menuRef} id="primary-navigation" className={`primary-nav${menuOpen ? ' is-open' : ''}`} onClick={event => { if(event.target.closest('a'))setMenuOpen(false); }}><Link to="/catalogue">Marketplace</Link><Link to="/enquiries">{fr ? 'Demandes' : 'Enquiries'}</Link>{profile?.role === 'seller' && <Link to="/seller">{fr ? 'Espace vendeur' : 'Seller space'}</Link>}{['admin','sub_admin'].includes(profile?.role) && <Link to="/admin">Administration</Link>}{!session&&<Link to="/seller/register">{fr ? 'Devenir vendeur' : 'Become a seller'}</Link>}
      <div className="preference-controls"><label className="preference-select"><Globe2 size={15}/><select aria-label={fr ? 'Choisir la langue' : 'Choose language'} value={language} onChange={event=>{setLanguage(event.target.value);setMenuOpen(false);}}><option value="en">EN</option><option value="fr">FR</option></select></label><label className="preference-select mode-select">{mode==='dark'?<Moon size={15}/>:<Sun size={15}/>}<select aria-label={fr ? 'Choisir le thème' : 'Choose light or dark mode'} value={mode} onChange={event=>{setMode(event.target.value);setMenuOpen(false);}}><option value="light">{fr ? 'Clair' : 'Light'}</option><option value="dark">{fr ? 'Sombre' : 'Dark'}</option></select></label></div><InstallAppButton/>
    </nav>
    <div className="head-actions">{!['admin','sub_admin'].includes(profile?.role)&&<Link className="outline small cart-link" to="/cart">Cart <span className="cart-count">{itemCount}</span></Link>}{session ? <>{profile?.full_name&&<span className="user-label">{profile.full_name}</span>}<button type="button" className="outline small sign-out-button" onClick={()=>{setLogoutError('');setLogoutConfirmOpen(true);}} disabled={logoutBusy} aria-label={logoutBusy ? (fr ? 'Déconnexion en cours' : 'Signing out') : (fr ? 'Déconnexion' : 'Sign out')} title={fr ? 'Déconnexion' : 'Sign out'}><LogOut size={16} aria-hidden="true"/><span className="sign-out-label">{logoutBusy ? (fr ? 'Déconnexion…' : 'Signing out…') : (fr ? 'Déconnexion' : 'Sign out')}</span></button>{logoutError&&<span className="sign-out-error" role="alert">{logoutError}</span>}</> : <Link className="button small" to="/seller/login">{fr ? 'Connexion vendeur' : 'Seller sign in'}</Link>}</div>
  </header>
  {logoutConfirmOpen&&<div className="confirm-backdrop logout-confirm-backdrop" onMouseDown={event=>{if(event.target===event.currentTarget&&!logoutBusy)setLogoutConfirmOpen(false);}}><section ref={logoutDialogRef} className="confirm-dialog logout-confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="logout-confirm-title" aria-describedby="logout-confirm-copy"><span className="confirm-icon"><LogOut size={20}/></span><span className="eyebrow">ACCOUNT SECURITY</span><h2 id="logout-confirm-title">Sign out of your account?</h2><p id="logout-confirm-copy">You will be signed out of this account on this device. You can sign in again at any time.</p>{logoutError&&<p className="notice logout-confirm-error" role="alert">{logoutError}</p>}<div className="confirm-actions"><button ref={cancelLogoutRef} type="button" className="outline" disabled={logoutBusy} onClick={()=>setLogoutConfirmOpen(false)}>Cancel</button><button type="button" className="button danger-button" disabled={logoutBusy} onClick={handleLogout}>{logoutBusy?'Signing out…':'Sign out'}</button></div></section></div>}
  </>;
}
