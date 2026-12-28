import React from 'react';
import { Link } from 'react-router-dom';
import { usePreferences } from '../../context/PreferencesContext';

export default function PrivacyPolicy() {
  const { language } = usePreferences();
  const fr = language === 'fr';
  return <main className="section policy-page">
    <span className="eyebrow">GLOBAL MARKET HUB</span>
    <h1>{fr ? 'Politique de confidentialité' : 'Privacy policy'}</h1>
    <p className="muted">{fr ? 'Dernière mise à jour : 28 décembre 2026' : 'Last updated: 28 December 2026'}</p>
    <section className="panel">
      <h2>{fr ? 'Données que vous fournissez' : 'Information you provide'}</h2>
      <ul>
        <li>{fr ? 'Pour un compte vendeur : nom, adresse e-mail, téléphone et informations professionnelles.' : 'For a seller account: your name, email address, phone number, and business details.'}</li>
        <li>{fr ? 'Pour les annonces : descriptions, prix, disponibilité et photos de produits.' : 'For listings: product descriptions, prices, availability, and product photos.'}</li>
        <li>{fr ? 'Pour une demande acheteur : nom, téléphone, adresse e-mail facultative, produits, quantité et message.' : 'For a buyer enquiry: name, phone number, optional email, requested products, quantity, and message.'}</li>
        <li>{fr ? 'Les informations nécessaires au traitement des ventes et commissions enregistrées.' : 'Information needed to record sales and calculate marketplace commissions.'}</li>
      </ul>
      <h2>{fr ? 'Utilisation et accès' : 'How information is used and accessed'}</h2>
      <p>{fr ? 'Ces données servent à authentifier les vendeurs, examiner les comptes, publier les annonces, répondre aux demandes et gérer les ventes. Les coordonnées des acheteurs sont accessibles au personnel autorisé de la marketplace. Les vendeurs peuvent consulter les demandes concernant leurs produits, sans recevoir les coordonnées privées de l’acheteur.' : 'This information is used to authenticate sellers, review accounts, publish listings, respond to enquiries, and manage sales. Buyer contact details are available to authorized marketplace staff. Sellers can see requests for their products without receiving the buyer’s private contact details.'}</p>
      <p>{fr ? 'L’authentification, la base de données et le stockage des fichiers sont fournis par le projet Supabase configuré par l’exploitant du site. Si vous choisissez de contacter quelqu’un par WhatsApp, WhatsApp traite les informations que vous lui envoyez selon ses propres règles.' : 'Authentication, database, and file storage are provided by the Supabase project configured by the site operator. If you choose to contact someone through WhatsApp, WhatsApp handles the information you send under its own terms.'}</p>
      <h2>{fr ? 'Stockage local et suivi' : 'Local storage and tracking'}</h2>
      <p>{fr ? 'Ce site n’utilise pas de publicité ciblée ni d’outil d’analyse des visites. Il conserve dans votre navigateur votre panier, vos préférences de langue et de thème ainsi que la fermeture du message de bienvenue. Ces données restent sur votre appareil.' : 'This site does not use targeted advertising or visit analytics. It stores your cart, language and theme preferences, and whether you dismissed the welcome message in your browser. This information remains on your device.'}</p>
      <h2>{fr ? 'Questions sur vos données' : 'Questions about your information'}</h2>
      <p>{fr ? 'Pour une question concernant les informations de votre compte ou une demande envoyée, contactez l’équipe de la marketplace.' : 'For questions about your account information or an enquiry you submitted, contact the marketplace team.'}</p>
    </section>
    <Link className="outline" to="/catalogue">{fr ? 'Retour au marché' : 'Return to marketplace'}</Link>
  </main>;
}
