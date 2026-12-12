import React from 'react';
import { ArrowDown, ClipboardList, PackageCheck, ShieldCheck, ShoppingBag, Store } from 'lucide-react';
import { usePreferences } from '../../context/PreferencesContext';

const content = {
  en: {
    eyebrow: 'MARKETPLACE GUIDE', title: 'How Global Market Hub works',
    intro: 'Follow a request from product discovery to seller response. Browsing is open to everyone; an account is only needed for account features.',
    buyer: { title: 'For buyers', steps: [
      ['Browse and compare', 'Search products, filter by category, and open a listing to see its description, price, stock, and seller.'],
      ['Ask or request', 'Send a product enquiry or add several products to your cart. An order request requires your name and phone number so the right people can reply.'],
      ['Seller-specific requests', 'The server checks that each product is active, available, and has enough listed stock. It creates a separate request for each product, grouped under one order reference.'],
      ['Confirm the details', 'The marketplace team coordinates with you and the seller to confirm availability, final price, delivery, and payment. Sending a request does not charge you or reserve stock.']
    ]},
    seller: { title: 'For sellers', steps: [
      ['Register and complete your profile', 'Seller accounts may need administrator approval before they can publish products.'],
      ['Create listings', 'Add product details, price, stock, and photos. Large photos are compressed in the browser and uploaded to the product image store.'],
      ['Receive relevant requests', 'Each seller sees only the enquiries for their own products. Seller views omit the buyer’s phone number and email. Contact the marketplace team to coordinate a response with the buyer.'],
      ['Update listings', 'Edit product information, availability, and stock from the seller dashboard. Hidden, removed, or unavailable products no longer appear for buyers.']
    ]},
    admin: { title: 'For administrators', steps: [
      ['Review the marketplace', 'Admins manage seller approval, product moderation, categories, enquiries, and platform settings.'],
      ['Handle requests', 'Admins can view the complete order request, including the buyer’s provided phone number, and route each item to its seller.'],
      ['Record a completed sale', 'After buyer and seller agree, an authorized admin can record the confirmed sale. The server verifies seller, products, stock, and commission rules before updating inventory and commission records.'],
      ['Manage delegated access', 'Sub-admin access is limited by the permissions granted to their account and checked by the backend.']
    ]},
    flowTitle: 'Where information goes',
    flow: [
      ['Your browser', 'Searches listings and collects the details you enter in an enquiry or order form.'],
      ['Marketplace API', 'Validates request fields, checks product availability, and separates multi-seller orders into product-specific requests.'],
      ['Protected database', 'Stores accounts, listings, enquiries, orders, and administration records. Supabase authentication and database policies protect access.'],
      ['Relevant dashboards', 'The seller sees their own product requests without buyer contact details. Authorized admins can see order contact details to manage the marketplace.']
    ],
    privacyTitle: 'Privacy and payments',
    privacy: [
      'You can browse without signing in. The site asks for contact details when you submit an enquiry or order so someone can answer you.',
      'Contact details are shared with marketplace administrators and used to handle your request. Sellers receive the request for their product, without the buyer’s phone or email in their seller dashboard.',
      'The site records daily aggregate visit counts for administrator statistics; it is not an individual visitor history.',
      'Submitting an order request is not a payment. Agree on the final price, delivery, and payment with the seller before completing a purchase.'
    ]
  },
  fr: {
    eyebrow: 'GUIDE DE LA MARKETPLACE', title: 'Comment fonctionne Global Market Hub',
    intro: 'Suivez une demande depuis la découverte d’un produit jusqu’à la réponse du vendeur. La consultation est ouverte à tous ; un compte est nécessaire uniquement pour certaines fonctions.',
    buyer: { title: 'Pour les acheteurs', steps: [
      ['Parcourir et comparer', 'Recherchez des produits, filtrez par catégorie et ouvrez une annonce pour consulter sa description, son prix, son stock et son vendeur.'],
      ['Poser une question ou envoyer une demande', 'Envoyez une demande sur un produit ou ajoutez plusieurs produits à votre panier. Une demande de commande nécessite votre nom et votre téléphone pour permettre une réponse.'],
      ['Demandes séparées par vendeur', 'Le serveur vérifie que chaque produit est actif, disponible et suffisamment approvisionné. Il crée une demande distincte par produit et les regroupe sous une même référence de commande.'],
      ['Confirmer les détails', 'L’équipe de la marketplace coordonne avec vous et le vendeur la disponibilité, le prix final, la livraison et le paiement. L’envoi d’une demande ne vous facture pas et ne réserve pas le stock.']
    ]},
    seller: { title: 'Pour les vendeurs', steps: [
      ['Créer un compte et compléter le profil', 'Le compte vendeur peut nécessiter une approbation avant la publication des produits.'],
      ['Créer des annonces', 'Ajoutez les informations, le prix, le stock et les photos du produit. Les grandes photos sont compressées dans le navigateur puis envoyées au stockage des images.'],
      ['Recevoir les demandes pertinentes', 'Chaque vendeur ne voit que les demandes concernant ses produits. Son interface ne montre ni le téléphone ni l’e-mail de l’acheteur. Contactez l’équipe de la marketplace pour coordonner la réponse à l’acheteur.'],
      ['Modifier les annonces', 'Modifiez les informations, la disponibilité et le stock depuis le tableau de bord vendeur. Les produits masqués, retirés ou indisponibles ne sont plus présentés aux acheteurs.']
    ]},
    admin: { title: 'Pour les administrateurs', steps: [
      ['Gérer la marketplace', 'Les administrateurs gèrent les vendeurs, les annonces, les catégories, les demandes et les paramètres.'],
      ['Traiter les demandes', 'Les administrateurs peuvent consulter la demande complète, y compris le téléphone fourni par l’acheteur, et acheminer chaque article au vendeur concerné.'],
      ['Enregistrer une vente conclue', 'Après accord entre acheteur et vendeur, un administrateur autorisé peut enregistrer la vente. Le serveur vérifie le vendeur, les produits, le stock et les règles de commission avant la mise à jour.'],
      ['Gérer les accès délégués', 'Les sous-administrateurs n’accèdent qu’aux fonctions autorisées pour leur compte ; le serveur vérifie ces permissions.']
    ]},
    flowTitle: 'Où vont les informations ?',
    flow: [
      ['Votre navigateur', 'Recherche les annonces et recueille les informations saisies dans une demande ou une commande.'],
      ['API de la marketplace', 'Valide les données, vérifie la disponibilité et sépare les commandes multi-vendeurs par produit.'],
      ['Base de données protégée', 'Conserve les comptes, annonces, demandes et données de gestion. L’authentification Supabase et les règles de base de données protègent les accès.'],
      ['Tableaux de bord concernés', 'Le vendeur voit les demandes de ses produits sans coordonnées de l’acheteur. Les administrateurs autorisés peuvent voir les coordonnées nécessaires à la gestion.']
    ],
    privacyTitle: 'Confidentialité et paiements',
    privacy: [
      'Vous pouvez consulter le site sans vous connecter. Vos coordonnées sont demandées lorsque vous envoyez une demande afin qu’une personne puisse vous répondre.',
      'Les coordonnées sont transmises aux administrateurs pour traiter la demande. Le vendeur reçoit la demande concernant son produit, sans le téléphone ni l’e-mail de l’acheteur dans son tableau de bord.',
      'Le site conserve des totaux journaliers de visites pour les statistiques administrateur ; il ne s’agit pas d’un historique individuel des visiteurs.',
      'Envoyer une demande ne constitue pas un paiement. Convenez du prix final, de la livraison et du paiement avec le vendeur avant de conclure l’achat.'
    ]
  }
};

function Steps({ title, steps, icon: Icon }) {
  return <section className="how-steps-section"><div className="how-section-title"><span><Icon size={19}/></span><h2>{title}</h2></div><ol className="how-step-list">{steps.map(([heading, detail], index) => <li key={heading}><span className="how-step-number">{String(index + 1).padStart(2, '0')}</span><div><h3>{heading}</h3><p>{detail}</p></div></li>)}</ol></section>;
}

export default function HowItWorks() {
  const { language } = usePreferences();
  const copy = content[language === 'fr' ? 'fr' : 'en'];
  return <main className="section how-it-works-page">
    <header className="how-hero"><span className="eyebrow">{copy.eyebrow}</span><h1>{copy.title}</h1><p>{copy.intro}</p></header>
    <div className="how-steps-grid">
      <Steps {...copy.buyer} icon={ShoppingBag}/>
      <Steps {...copy.seller} icon={Store}/>
      <Steps {...copy.admin} icon={ClipboardList}/>
    </div>
    <section className="how-flow-section"><div className="how-section-title"><span><ArrowDown size={19}/></span><h2>{copy.flowTitle}</h2></div><ol className="how-flow-list">{copy.flow.map(([title, detail], index) => <li key={title}><span className="how-flow-index">{String(index + 1).padStart(2, '0')}</span><div><h3>{title}</h3><p>{detail}</p></div>{index < copy.flow.length - 1 && <ArrowDown className="how-flow-arrow" size={18}/>}</li>)}</ol></section>
    <section className="how-privacy panel"><span className="how-privacy-icon"><ShieldCheck size={21}/></span><div><h2>{copy.privacyTitle}</h2><ul>{copy.privacy.map(item => <li key={item}>{item}</li>)}</ul></div></section>
    <p className="how-completion-note"><PackageCheck size={18}/>{language === 'fr' ? 'Une commande devient une vente uniquement après confirmation et enregistrement par un administrateur autorisé.' : 'An order request becomes a sale only after confirmation and recording by an authorized administrator.'}</p>
  </main>;
}
