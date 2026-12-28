import React, { useMemo, useState } from 'react';
import { CircleHelp, Search } from 'lucide-react';
import { usePreferences } from '../../context/PreferencesContext';

const faqs = {
  en: [
    ['Buying', 'How do I browse products?', 'Open the marketplace catalogue to search by name or filter products by category. Product pages show the seller’s description, price, and listed availability.'],
    ['Buying', 'How do I use my cart?', 'Add available products to your cart, adjust quantities, and remove items at any time. The cart stores your selections on this device.'],
    ['Buying', 'Are displayed prices final?', 'Prices are supplied by sellers and may change. Check the product listing for the latest price and availability.'],
    ['Buying', 'Why was an item removed from my cart?', 'The listing may have been hidden, removed, or become unavailable. The cart checks availability when you open it.'],
    ['Accounts', 'Do I need an account to browse?', 'No. You can browse the marketplace without creating an account. Seller accounts are required to manage a shop and its listings.'],
    ['Selling', 'How can I list products?', 'Create a seller account and provide your shop details. An administrator reviews seller accounts before approving access to seller tools.'],
    ['Selling', 'When can I manage my shop?', 'After an administrator approves your seller account, you can add products, update listings, and manage your business profile.'],
    ['Selling', 'Can I hide or remove a listing?', 'Use product management in your seller dashboard to update availability or remove a listing.'],
    ['Selling', 'What photos can I upload?', 'Use clear product photos in a supported format. Large images are compressed before they are saved.'],
    ['Payments', 'Does the marketplace collect payment?', 'Global Market Hub displays listings and records sales entered by administrators. Payment arrangements are handled outside the marketplace.'],
    ['Accounts', 'How do sellers reset a password?', 'Choose “Forgot password?” on the seller sign-in page and follow the secure link sent to the account email.'],
    ['Accounts', 'Why do sellers confirm their email?', 'Email confirmation helps verify ownership of the seller account. Follow the confirmation link sent after registration.']
  ],
  fr: [
    ['Acheter', 'Comment parcourir les produits ?', 'Ouvrez le catalogue pour rechercher un produit par nom ou filtrer par catégorie. Chaque fiche présente la description, le prix et la disponibilité indiquée par le vendeur.'],
    ['Acheter', 'Comment utiliser mon panier ?', 'Ajoutez des produits disponibles, modifiez les quantités et retirez des articles à tout moment. Le panier conserve vos sélections sur cet appareil.'],
    ['Acheter', 'Les prix affichés sont-ils définitifs ?', 'Les prix sont fournis par les vendeurs et peuvent changer. Consultez la fiche pour connaître le prix et la disponibilité actuels.'],
    ['Acheter', 'Pourquoi un article a-t-il été retiré du panier ?', 'L’annonce peut avoir été masquée, retirée ou être indisponible. Le panier vérifie la disponibilité à son ouverture.'],
    ['Comptes', 'Dois-je créer un compte pour parcourir le site ?', 'Non. Vous pouvez consulter la marketplace sans compte. Un compte vendeur est nécessaire pour gérer une boutique et ses annonces.'],
    ['Vendeurs', 'Comment publier des produits ?', 'Créez un compte vendeur et renseignez les informations de votre boutique. Un administrateur examine les comptes avant d’autoriser l’accès aux outils vendeur.'],
    ['Vendeurs', 'Quand puis-je gérer ma boutique ?', 'Après l’approbation de votre compte par un administrateur, vous pouvez ajouter des produits, modifier vos annonces et gérer votre profil professionnel.'],
    ['Vendeurs', 'Puis-je masquer ou retirer une annonce ?', 'Utilisez la gestion des produits dans votre espace vendeur pour modifier la disponibilité ou retirer une annonce.'],
    ['Vendeurs', 'Quelles photos puis-je ajouter ?', 'Utilisez des photos nettes dans un format accepté. Les grandes images sont compressées avant leur enregistrement.'],
    ['Paiements', 'La marketplace encaisse-t-elle les paiements ?', 'Global Market Hub présente les annonces et enregistre les ventes saisies par les administrateurs. Les paiements sont organisés en dehors de la marketplace.'],
    ['Comptes', 'Comment réinitialiser le mot de passe vendeur ?', 'Choisissez « Mot de passe oublié ? » sur la page de connexion vendeur et suivez le lien sécurisé envoyé à l’adresse e-mail du compte.'],
    ['Comptes', 'Pourquoi confirmer l’adresse e-mail vendeur ?', 'La confirmation permet de vérifier que le compte vendeur vous appartient. Suivez le lien envoyé après votre inscription.']
  ]
};

export default function FAQ() {
  const { language } = usePreferences();
  const [query, setQuery] = useState('');
  const french = language === 'fr';
  const rows = faqs[french ? 'fr' : 'en'];
  const filtered = useMemo(() => rows.filter(row => row.slice(1).join(' ').toLowerCase().includes(query.toLowerCase())), [rows, query]);
  const groups = [...new Set(filtered.map(([category]) => category))];
  return <main className="section faq-page"><div className="section-heading"><div><span className="eyebrow">{french ? 'AIDE' : 'HELP CENTRE'}</span><h2>{french ? 'Questions fréquentes' : 'Frequently asked questions'}</h2><p className="muted">{french ? 'Des réponses sur les achats, les ventes et votre compte.' : 'Answers about buying, selling, and your account.'}</p></div></div>
    <label className="faq-search"><Search size={18}/><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder={french ? 'Rechercher une question' : 'Search questions'}/></label>
    {!filtered.length && <div className="panel faq-empty"><CircleHelp size={22}/><p>{french ? 'Aucune question correspondante.' : 'No matching questions found.'}</p></div>}
    {groups.map(group => <section className="faq-group" key={group}><h3>{group}</h3><div className="faq-list">{filtered.filter(row => row[0] === group).map(([, question, answer]) => <details className="faq-item" key={question}><summary>{question}</summary><p>{answer}</p></details>)}</div></section>)}
  </main>;
}
