import React from 'react';
import { Link } from 'react-router-dom';
import { usePreferences } from '../../context/PreferencesContext';

export default function PrivacyPolicy() {
  const { language } = usePreferences();
  const fr = language === 'fr';
  return <main className="section policy-page">
    <span className="eyebrow">GLOBAL MARKET HUB</span>
    <h1>{fr ? 'Politique de confidentialite' : 'Privacy &amp; Confidentiality Policy'}</h1>
    <p className="muted">Version 2026-12-17</p>
    <section className="panel">
      <h2>{fr ? 'Informations recueillies' : 'Information we collect'}</h2>
      <ul>
        <li>{fr ? 'Informations du compte vendeur, notamment votre nom, votre adresse e-mail et vos données de connexion.' : 'Seller account details such as your name, email address, and sign-in information.'}</li>
        <li>{fr ? 'Coordonnees du vendeur, informations professionnelles, annonces et images des produits.' : 'Seller details such as phone number, business information, product listings, and images.'}</li>
        <li>{fr ? 'Informations envoyees dans les demandes de produits et commandes, dont votre nom, telephone, articles et message.' : 'Information you submit in product enquiries and order requests, including your name, phone number, requested items, and message.'}</li>
        <li>{fr ? 'Activite de compte necessaire au fonctionnement et a la protection de la marketplace.' : 'Basic account activity needed to operate and protect the marketplace.'}</li>
        <li>{fr ? 'Nombre agrege et anonyme de visites par jour et type general de page. Aucun nom, e-mail, identifiant visiteur ou historique individuel n’est enregistre dans ces statistiques.' : 'Anonymous aggregate visit counts by day and general page type. These statistics do not store names, emails, visitor IDs, or individual browsing histories.'}</li>
      </ul>
      <h2>{fr ? 'Utilisation et partage' : 'How we use and share it'}</h2>
      <ul>
        <li>{fr ? 'Créer et sécuriser les comptes vendeurs et fournir les fonctions de la marketplace.' : 'To create and secure seller accounts and provide marketplace features.'}</li>
        <li>{fr ? 'Transmettre une demande de produit ou commande au personnel et au vendeur concernes pour obtenir une reponse.' : 'To pass a product enquiry or order request to the marketplace staff and seller handling it so they can respond.'}</li>
        <li>{fr ? 'Traiter les donnees de connexion et de la marketplace au moyen des services configures, dont Supabase.' : 'To process authentication and marketplace data using services configured by the site operator, including Supabase.'}</li>
      </ul>
      <h2>{fr ? 'Commissions sur les ventes' : 'Commissions on sales'}</h2>
      <p>{fr ? 'Global Market Hub perçoit une commission sur chaque vente réalisée par l’intermédiaire de la marketplace. La commission est calculée selon le pourcentage indiqué dans l’accord actif du vendeur et sur le montant total enregistré de la vente. Nous utilisons les informations relatives à la vente et au compte vendeur pour calculer et enregistrer ces commissions.' : 'Global Market Hub earns a commission on every sale completed through the marketplace. The commission is calculated using the percentage in the seller’s active agreement and is based on the recorded sale total. We use sale and seller account information to calculate and record these commissions.'}</p>
      <h2>{fr ? 'Vos choix' : 'Your choices'}</h2>
      <ul>
        <li>{fr ? 'Les acheteurs peuvent consulter la marketplace et envoyer des demandes sans créer de compte. Seuls les vendeurs ont un compte de connexion.' : 'Buyers can browse the marketplace and send requests without an account. Only sellers have sign-in accounts.'}</li>
        <li>{fr ? 'Les vendeurs peuvent mettre à jour les informations de profil accessibles dans leur compte.' : 'Sellers can update profile details available in their accounts.'}</li>
        <li>{fr ? 'Pour toute question, contactez le responsable de la marketplace par le canal de contact indique.' : 'For questions or information requests, contact the marketplace operator through the contact channel provided for this service.'}</li>
      </ul>
      <p>{fr ? 'Cette politique concerne les informations envoyees via Global Market Hub. Le responsable du site doit fournir ses coordonnees a jour et tout avis supplementaire requis.' : 'This policy covers information submitted through Global Market Hub. The site operator should provide current contact details and any additional notices required where the service operates.'}</p>
    </section>
    <Link className="outline" to="/catalogue">{fr ? 'Retour au marché' : 'Return to marketplace'}</Link>
  </main>;
}
