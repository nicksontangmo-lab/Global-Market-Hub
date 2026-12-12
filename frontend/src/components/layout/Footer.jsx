import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { usePreferences } from '../../context/PreferencesContext';

export default function Footer() {
  const { mode, language } = usePreferences();
  const fr = language === 'fr';
  return <footer className="site-footer">
    <div className="footer-inner">
      <section className="footer-cta">
        <div>
          <span className="footer-kicker">GLOBAL MARKET HUB</span>
          <h2>{fr ? 'Trouvez des produits. Créez des partenariats.' : 'Find products. Build partnerships.'}</h2>
          <p>{fr ? 'Une façon simple de mettre en relation acheteurs et vendeurs indépendants.' : 'A clearer way for buyers and independent sellers to connect.'}</p>
        </div>
        <Link className="footer-cta-link" to="/catalogue">{fr ? 'Explorer la marketplace' : 'Explore the marketplace'} <ArrowUpRight size={17}/></Link>
      </section>

      <div className="footer-columns">
        <div className="footer-about">
          <Link className="footer-logo" to="/" aria-label="Global Market Hub home"><img className="footer-logo-image" src={mode === 'dark' ? '/logo-dark.svg' : '/logo.svg'} alt="Global Market Hub" width="620" height="160" loading="lazy"/></Link>
          <p>{fr ? 'Découvrez des produits, comparez les offres et envoyez une demande directement.' : 'Discover goods, compare options, and send a request directly through the marketplace.'}</p>
        </div>

        <nav className="footer-column" aria-label={fr ? 'Liens marketplace' : 'Marketplace links'}>
          <h3>Marketplace</h3>
          <Link to="/catalogue">{fr ? 'Parcourir les produits' : 'Browse products'}</Link>
          <Link to="/cart">{fr ? 'Votre panier' : 'Your cart'}</Link>
          <Link to="/account">{fr ? 'Compte acheteur' : 'Buyer account'}</Link>
        </nav>

        <nav className="footer-column" aria-label={fr ? 'Liens vendeurs' : 'Seller links'}>
          <h3>{fr ? 'Pour les vendeurs' : 'For sellers'}</h3>
          <Link to="/seller/register">{fr ? 'Devenir vendeur' : 'Become a seller'}</Link>
          <Link to="/seller/login">{fr ? 'Connexion vendeur' : 'Seller sign in'}</Link>
        </nav>

        <nav className="footer-column" aria-label={fr ? 'Aide et politiques' : 'Help and policies'}>
          <h3>{fr ? 'Aide et politiques' : 'Help & policies'}</h3>
          <Link to="/how-it-works">{fr ? 'Comment ça fonctionne' : 'How it works'}</Link>
          <Link to="/enquiries">{fr ? 'Contacter l’équipe' : 'Contact the team'}</Link>
          <Link to="/faq">{fr ? 'Questions fréquentes' : 'Frequently asked questions'}</Link>
          <Link to="/privacy">{fr ? 'Confidentialité' : 'Privacy & confidentiality'}</Link>
        </nav>
      </div>

      <div className="footer-legal">
        <span>© {new Date().getFullYear()} Global Market Hub. {fr ? 'Tous droits réservés.' : 'All rights reserved.'}</span>
        <span>{fr ? 'Le vendeur confirme chaque demande avant la vente.' : 'Order requests are confirmed with sellers before a sale is completed.'}</span>
      </div>
    </div>
  </footer>;
}
