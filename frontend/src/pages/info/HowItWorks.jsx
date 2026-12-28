import React from 'react';
import { PackageCheck, ShoppingBag, Store } from 'lucide-react';
import { usePreferences } from '../../context/PreferencesContext';

const content = {
  en: {
    eyebrow: 'MARKETPLACE GUIDE', title: 'How Global Market Hub works',
    intro: 'Browse products, compare sellers, and keep a cart of products you are considering.',
    buyer: { title: 'For buyers', steps: [['Browse products', 'Search the catalogue and filter by category. Open a listing to see its description, price, availability, and seller.'], ['Save products', 'Add available products to your cart and adjust quantities as you compare listings.'], ['Review the listing', 'Prices and availability are provided by sellers and may change. Check the product page for current details.']] },
    seller: { title: 'For sellers', steps: [['Create your seller profile', 'Register with your business name, contact details, and shop information.'], ['Wait for account review', 'An administrator reviews seller accounts and sends a confirmation message when the review is complete.'], ['List products', 'After approval, add product descriptions, prices, stock quantities, and photos.']] },
    privacyTitle: 'Simple marketplace browsing', privacy: ['Browsing the catalogue does not require an account.', 'Seller contact details are used to manage seller accounts and shops.', 'Prices, availability, and product descriptions are supplied by sellers.'],
    note: 'Browse the catalogue. Save products to your cart. Create a seller account to list products.'
  },
  fr: {
    eyebrow: 'GUIDE DE LA MARKETPLACE', title: 'Comment fonctionne Global Market Hub',
    intro: 'Parcourez les produits, comparez les vendeurs et conservez les articles qui vous intéressent dans votre panier.',
    buyer: { title: 'Pour les acheteurs', steps: [['Parcourir les produits', 'Recherchez dans le catalogue et filtrez par catégorie. Ouvrez une annonce pour voir sa description, son prix, sa disponibilité et le vendeur.'], ['Enregistrer des produits', 'Ajoutez les produits disponibles au panier et modifiez les quantités pendant que vous comparez les annonces.'], ['Consulter l’annonce', 'Les prix et disponibilités sont indiqués par les vendeurs et peuvent changer. Consultez la fiche pour les informations actuelles.']] },
    seller: { title: 'Pour les vendeurs', steps: [['Créer votre profil vendeur', 'Inscrivez-vous avec le nom de votre entreprise, vos coordonnées et les informations de votre boutique.'], ['Attendre l’examen du compte', 'Un administrateur examine les comptes vendeur et envoie un message de confirmation à la fin de l’examen.'], ['Publier des produits', 'Après approbation, ajoutez les descriptions, prix, quantités disponibles et photos de vos produits.']] },
    privacyTitle: 'Une navigation simple', privacy: ['La consultation du catalogue ne nécessite aucun compte.', 'Les coordonnées des vendeurs servent à gérer les comptes et les boutiques.', 'Les prix, disponibilités et descriptions sont fournis par les vendeurs.'],
    note: 'Parcourez le catalogue. Enregistrez des produits dans votre panier. Créez un compte vendeur pour publier.'
  }
};

function Steps({ title, steps, icon: Icon }) {
  return <section className="how-steps-section"><div className="how-section-title"><span><Icon size={19}/></span><h2>{title}</h2></div><ol className="how-step-list">{steps.map(([heading, detail], index) => <li key={heading}><span className="how-step-number">{String(index + 1).padStart(2, '0')}</span><div><h3>{heading}</h3><p>{detail}</p></div></li>)}</ol></section>;
}

export default function HowItWorks() {
  const { language } = usePreferences();
  const copy = content[language === 'fr' ? 'fr' : 'en'];
  return <main className="section how-it-works-page"><header className="how-hero"><span className="eyebrow">{copy.eyebrow}</span><h1>{copy.title}</h1><p>{copy.intro}</p></header><div className="how-steps-grid"><Steps {...copy.buyer} icon={ShoppingBag}/><Steps {...copy.seller} icon={Store}/></div><section className="how-privacy panel"><span className="how-privacy-icon"><PackageCheck size={21}/></span><div><h2>{copy.privacyTitle}</h2><ul>{copy.privacy.map(item => <li key={item}>{item}</li>)}</ul></div></section><p className="how-completion-note"><PackageCheck size={18}/>{copy.note}</p></main>;
}
