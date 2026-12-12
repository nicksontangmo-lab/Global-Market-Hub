import React, { useEffect, useState } from 'react';
import { usePreferences } from '../../context/PreferencesContext';

const INTRO_STORAGE_KEY = 'gmh-intro-seen';

const slides = {
  en: [
    {
      image: '/images/splash-marketplace.svg',
      alt: 'A selection of products in an online marketplace',
      eyebrow: 'WELCOME TO GLOBAL MARKET HUB',
      title: 'Discover products from independent sellers.',
      body: 'Browse goods across categories and find products that fit your needs.'
    },
    {
      image: '/images/splash-connections.svg',
      alt: 'A buyer and seller connected through the marketplace',
      eyebrow: 'BUYERS AND SELLERS',
      title: 'Build a direct connection.',
      body: 'Send a product enquiry or order request and let the seller confirm availability and delivery.'
    },
    {
      image: '/images/splash-enquiry.svg',
      alt: 'A buyer sending a product enquiry',
      eyebrow: 'READY WHEN YOU ARE',
      title: 'Ask first. Confirm together.',
      body: 'Your request is not a payment. The seller confirms the details with you before a sale is completed.'
    }
  ],
  fr: [
    {
      image: '/images/splash-marketplace.svg',
      alt: 'Une sélection de produits sur une marketplace en ligne',
      eyebrow: 'BIENVENUE SUR GLOBAL MARKET HUB',
      title: 'Découvrez les produits de vendeurs indépendants.',
      body: 'Parcourez les catégories et trouvez les produits qui vous conviennent.'
    },
    {
      image: '/images/splash-connections.svg',
      alt: 'Un acheteur et un vendeur mis en relation sur la marketplace',
      eyebrow: 'ACHETEURS ET VENDEURS',
      title: 'Créez un contact direct.',
      body: 'Envoyez une demande sur un produit et laissez le vendeur confirmer la disponibilité et la livraison.'
    },
    {
      image: '/images/splash-enquiry.svg',
      alt: 'Un acheteur qui envoie une demande sur un produit',
      eyebrow: 'À VOUS DE DÉCOUVRIR',
      title: 'Demandez d’abord. Confirmez ensemble.',
      body: 'Votre demande n’est pas un paiement. Le vendeur confirme les détails avec vous avant la vente.'
    }
  ]
};

export default function SplashIntro() {
  const { language } = usePreferences();
  const fr = language === 'fr';
  const currentSlides = slides[fr ? 'fr' : 'en'];
  const [open, setOpen] = useState(() => {
    try { return localStorage.getItem(INTRO_STORAGE_KEY) !== 'true'; }
    catch { return true; }
  });
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    if (!open) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previousOverflow; };
  }, [open]);

  if (!open) return null;

  function finish() {
    try { localStorage.setItem(INTRO_STORAGE_KEY, 'true'); } catch { /* Keep this session usable when storage is disabled. */ }
    setOpen(false);
  }

  const slide = currentSlides[current];
  return <div className="intro-backdrop">
    <section className="intro-dialog" role="dialog" aria-modal="true" aria-labelledby="intro-title" aria-describedby="intro-copy">
      <img className="intro-art" src={slide.image} alt={slide.alt}/>
      <div className="intro-copy">
        <span className="eyebrow">{slide.eyebrow}</span>
        <p className="intro-step">{fr ? 'Petite présentation' : 'A quick introduction'} · {current + 1} {fr ? 'sur' : 'of'} {currentSlides.length}</p>
        <h2 id="intro-title">{slide.title}</h2>
        <p id="intro-copy">{slide.body}</p>
        <div className="intro-dots" aria-label={fr ? `Page ${current + 1} sur ${currentSlides.length}` : `Introduction page ${current + 1} of ${currentSlides.length}`}>
          {currentSlides.map((item, index) => <span key={item.eyebrow} className={index === current ? 'active' : ''}/>) }
        </div>
        <div className="intro-actions">
          <button type="button" className="text-button" onClick={finish}>{fr ? 'Passer' : 'Skip'}</button>
          {current > 0 && <button type="button" className="outline" onClick={() => setCurrent(value => value - 1)}>{fr ? 'Retour' : 'Back'}</button>}
          <button type="button" className="button" onClick={() => current === currentSlides.length - 1 ? finish() : setCurrent(value => value + 1)}>
            {current === currentSlides.length - 1 ? (fr ? 'Explorer la marketplace' : 'Explore marketplace') : (fr ? 'Suivant' : 'Next')}
          </button>
        </div>
      </div>
    </section>
  </div>;
}
