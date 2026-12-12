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
  const menuRef = useRef(null);
  const toggleRef = useRef(null);
  const fr = language === 'fr';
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
    <div className="head-actions"><Link className="outline small cart-link" to="/cart">Cart <span className="cart-count">{itemCount}</span></Link>{session ? <><span className="user-label">{profile?.full_name || session.user.email}</span><button className="outline small" onClick={onLogout}><LogOut size={15}/> Sign out</button></> : <Link className="button small" to="/account">Sign in</Link>}</div>
  </header>;
}
