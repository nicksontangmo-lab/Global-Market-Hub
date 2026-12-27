import React, { useMemo, useState } from 'react';
import { Search, CircleHelp } from 'lucide-react';
import { usePreferences } from '../../context/PreferencesContext';

const faqs = {
  en: [
    ['Buying', 'How do I buy a product?', 'Add products to your cart and send an order request with your contact details. The seller must confirm availability, final price, delivery, and payment arrangements before a sale is completed.'],
    ['Buying', 'Does submitting a request charge me?', 'No. Global Market Hub sends an enquiry to the seller. It does not take payment or reserve stock.'],
    ['Buying', 'What happens when a product disappears?', 'A hidden or removed listing is unavailable to buyers. If it is already in your saved cart, it is removed the next time you open the cart.'],
    ['Accounts', 'Do buyers need an account?', 'No. Anyone can browse the marketplace and send product or order requests without signing in. Only sellers need an account to manage a seller profile and listings.'],
    ['Selling', 'How can I list products?', 'Create a seller account and complete your business profile. Seller approval may be required before products become visible in the marketplace.'],
    ['Selling', 'Can I change a listing after publishing?', 'Sellers can edit product details, photos, and stock from the seller dashboard. Listings may be reviewed before they appear.'],
    ['Privacy', 'Who receives my enquiry details?', 'Your name, phone number, message, and requested items are shared with the marketplace staff and seller handling your request so they can respond.'],
    ['Support', 'How do I contact the team?', 'Use the Enquiries page to send a message to the marketplace team. Include the product name or request reference when relevant.'],
    ['Buying', 'Are the displayed prices final?', 'Prices are displayed as supplied by sellers. Confirm the final price, currency, availability, delivery, and payment arrangements with the seller before completing a purchase.'],
    ['Buying', 'Can I request more than one product?', 'Yes. Add available listings to your cart, set quantities, and submit one request. Cart totals are estimates and are grouped by currency.'],
    ['Buying', 'Can I change the quantity in my cart?', 'Yes. Adjust the quantity on the cart page. The available quantity is limited by the listing’s current stock; the seller still confirms availability.'],
    ['Buying', 'Why was an item removed from my cart?', 'The listing may have been hidden, removed, or its seller account suspended. The cart checks listing availability when you open it and removes items that can no longer be requested.'],
    ['Buying', 'How do I ask a seller a question?', 'Open the product and use its enquiry form. Include a reachable phone number and a clear message so the seller or marketplace team can respond.'],
    ['Accounts', 'How do sellers reset a password?', 'Choose “Forgot password?” on the seller sign-in page and enter the seller account email. Use the secure link sent to the inbox to choose a new password.'],
    ['Accounts', 'Why do sellers need to confirm an email?', 'Email confirmation helps verify seller account ownership. Follow the confirmation link sent after seller registration before signing in.'],
    ['Selling', 'When will my listing appear?', 'New listings may need administrator review, and the seller account must be approved. Check your seller dashboard for the listing status.'],
    ['Selling', 'Can I hide or delete a listing?', 'Use product management in your seller dashboard. Removing a listing makes it unavailable to buyers; saved carts remove unavailable items the next time they are opened.'],
    ['Selling', 'What photos can I upload?', 'Use clear product photos in supported formats. The listing form compresses large uploads and lets you preview images before saving.'],
    ['Selling', 'How are stock and orders handled?', 'The marketplace sends order requests to sellers. A request does not reserve stock, and sellers must confirm quantities before a sale is completed.'],
    ['Payments', 'Does Global Market Hub collect payment?', 'The marketplace currently records requests and confirmed sales; it does not charge buyers when they submit a request. Agree on payment details directly with the seller.'],
    ['Privacy', 'Can I browse without sharing contact details?', 'Yes. Browsing does not require an account. Contact details are requested when you submit an enquiry or order request so the team or seller can reply.'],
    ['Privacy', 'How can I request help with my account data?', 'Use the Enquiries page to contact the marketplace operator. Include the account email and describe your request; never send your password.'],
    ['Support', 'What should I include in a support request?', 'Share the product name or request reference, what happened, and a contact number. Do not include passwords, payment card details, or verification codes.']
  ],
  fr: [
    ['Acheter', 'Comment acheter un produit ?', 'Ajoutez les produits au panier et envoyez une demande avec vos coordonnées. Le vendeur doit confirmer la disponibilité, le prix final, la livraison et le paiement avant la vente.'],
    ['Acheter', 'L’envoi d’une demande me facture-t-il ?', 'Non. Global Market Hub transmet une demande au vendeur. Aucun paiement n’est prélevé et le stock n’est pas réservé.'],
    ['Acheter', 'Que se passe-t-il si un produit disparaît ?', 'Une annonce masquée ou supprimée n’est plus disponible. Si elle se trouve dans votre panier, elle en sera retirée à la prochaine ouverture du panier.'],
    ['Comptes', 'Les acheteurs doivent-ils créer un compte ?', 'Non. Tout le monde peut consulter la marketplace et envoyer une demande de produit ou de commande sans se connecter. Seuls les vendeurs ont besoin d’un compte pour gérer leur profil et leurs annonces.'],
    ['Vendeurs', 'Comment publier mes produits ?', 'Créez un compte vendeur et complétez votre profil professionnel. Une approbation peut être nécessaire avant la publication.'],
    ['Vendeurs', 'Puis-je modifier une annonce ?', 'Les vendeurs peuvent modifier les informations, les photos et le stock depuis leur tableau de bord. Les annonces peuvent être examinées avant publication.'],
    ['Confidentialité', 'Qui reçoit les détails de ma demande ?', 'Votre nom, votre téléphone, votre message et les articles demandés sont transmis à l’équipe et au vendeur concernés pour qu’ils puissent répondre.'],
    ['Assistance', 'Comment contacter l’équipe ?', 'Utilisez la page Demandes pour écrire à l’équipe de la marketplace. Indiquez le produit ou la référence de la demande si nécessaire.'],
    ['Acheter', 'Les prix affichés sont-ils définitifs ?', 'Les prix sont indiqués par les vendeurs. Confirmez le prix final, la devise, la disponibilité, la livraison et le paiement avec le vendeur avant l’achat.'],
    ['Acheter', 'Puis-je demander plusieurs produits ?', 'Oui. Ajoutez des annonces disponibles au panier, choisissez les quantités puis envoyez une demande. Les totaux sont estimatifs et regroupés par devise.'],
    ['Acheter', 'Puis-je modifier la quantité dans mon panier ?', 'Oui. Modifiez la quantité dans le panier. Elle est limitée au stock indiqué ; le vendeur doit toujours confirmer la disponibilité.'],
    ['Acheter', 'Pourquoi un article a-t-il été retiré du panier ?', 'L’annonce a peut-être été masquée ou supprimée, ou le compte vendeur suspendu. Le panier vérifie la disponibilité à son ouverture et retire les articles qui ne peuvent plus être demandés.'],
    ['Acheter', 'Comment poser une question au vendeur ?', 'Ouvrez le produit et utilisez le formulaire de demande. Indiquez un numéro de téléphone joignable et un message clair.'],
    ['Comptes', 'Comment un vendeur réinitialise-t-il son mot de passe ?', 'Choisissez « Mot de passe oublié ? » sur la page de connexion vendeur et saisissez l’adresse e-mail du compte vendeur. Utilisez le lien sécurisé reçu pour choisir un nouveau mot de passe.'],
    ['Comptes', 'Pourquoi les vendeurs doivent-ils confirmer leur adresse e-mail ?', 'La confirmation permet de vérifier que le compte vendeur vous appartient. Suivez le lien reçu après votre inscription avant de vous connecter.'],
    ['Vendeurs', 'Quand mon annonce sera-t-elle visible ?', 'Les nouvelles annonces peuvent devoir être examinées et le compte vendeur doit être approuvé. Consultez le statut dans votre tableau de bord vendeur.'],
    ['Vendeurs', 'Puis-je masquer ou supprimer une annonce ?', 'Utilisez la gestion des produits dans le tableau de bord vendeur. Une annonce retirée n’est plus disponible ; les paniers enregistrés sont actualisés à leur prochaine ouverture.'],
    ['Vendeurs', 'Quelles photos puis-je envoyer ?', 'Utilisez des photos nettes dans un format accepté. Le formulaire compresse les fichiers volumineux et permet de prévisualiser les photos avant l’enregistrement.'],
    ['Vendeurs', 'Comment sont gérés le stock et les commandes ?', 'La marketplace transmet les demandes aux vendeurs. Une demande ne réserve pas le stock ; le vendeur doit confirmer la quantité avant la vente.'],
    ['Paiements', 'Global Market Hub encaisse-t-il les paiements ?', 'La marketplace enregistre les demandes et les ventes confirmées ; aucun paiement n’est prélevé lors de l’envoi d’une demande. Convenez du paiement directement avec le vendeur.'],
    ['Confidentialité', 'Puis-je consulter le site sans partager mes coordonnées ?', 'Oui. La consultation ne nécessite pas de compte. Les coordonnées sont demandées lors de l’envoi d’une demande afin que l’équipe ou le vendeur puisse répondre.'],
    ['Confidentialité', 'Comment demander de l’aide concernant mes données ?', 'Contactez l’exploitant de la marketplace via la page Demandes. Indiquez l’e-mail du compte et votre demande ; ne communiquez jamais votre mot de passe.'],
    ['Assistance', 'Que faut-il inclure dans une demande d’assistance ?', 'Indiquez le produit ou la référence de demande, expliquez le problème et fournissez un numéro joignable. N’envoyez ni mot de passe, ni carte bancaire, ni code de vérification.']
  ]
};

export default function FAQ() {
  const { language } = usePreferences();
  const [query, setQuery] = useState('');
  const french = language === 'fr';
  const rows = faqs[french ? 'fr' : 'en'];
  const filtered = useMemo(() => rows.filter(row => row.slice(1).join(' ').toLowerCase().includes(query.toLowerCase())), [rows, query]);
  const groups = [...new Set(filtered.map(([category]) => category))];
  return <main className="section faq-page"><div className="section-heading"><div><span className="eyebrow">{french ? 'AIDE' : 'HELP CENTRE'}</span><h2>{french ? 'Questions fréquentes' : 'Frequently asked questions'}</h2><p className="muted">{french ? 'Des réponses simples sur les achats, les ventes et votre compte.' : 'Clear answers about buying, selling, and your account.'}</p></div></div>
    <label className="faq-search"><Search size={18}/><input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder={french ? 'Rechercher une question' : 'Search questions'}/></label>
    {!filtered.length && <div className="panel faq-empty"><CircleHelp size={22}/><p>{french ? 'Aucune question correspondante.' : 'No matching questions found.'}</p></div>}
    {groups.map(group=><section className="faq-group" key={group}><h3>{group}</h3><div className="faq-list">{filtered.filter(row=>row[0]===group).map(([,question,answer])=><details className="faq-item" key={question}><summary>{question}</summary><p>{answer}</p></details>)}</div></section>)}
  </main>;
}
