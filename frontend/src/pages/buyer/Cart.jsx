import React from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useCart } from '../../context/CartContext';
import { usePreferences } from '../../context/PreferencesContext';

export default function Cart() {
  const { items, setItemQuantity, removeItem } = useCart();
  const { language } = usePreferences();
  const fr = language === 'fr';
  const [cartNotice, setCartNotice] = useState('');
  const [quantityDrafts, setQuantityDrafts] = useState({});

  useEffect(() => {
    if (!items.length) return undefined;
    let current = true;
    const productIds = items.map(item => item.id);
    supabase.from('products').select('id').in('id', productIds).eq('status', 'active').eq('is_available', true)
      .then(({ data, error }) => {
        if (!current) return;
        if (error) { setCartNotice(error.message || 'Could not check product availability.'); return; }
        const available = new Set((data || []).map(product => product.id));
        const ids = productIds.filter(id => !available.has(id));
        if (ids.length) {
          ids.forEach(removeItem);
          setCartNotice(`${ids.length} unavailable ${ids.length === 1 ? 'product was' : 'products were'} removed from your cart because the listing is no longer available.`);
        }
      }).catch(error => { if (current) setCartNotice(error.message || 'Could not check product availability.'); });
    return () => { current = false; };
  }, [items, removeItem]);

  const totalsByCurrency = useMemo(() => items.reduce((totals, item) => {
    const currency = item.currency || 'XAF';
    totals[currency] = (totals[currency] || 0) + Number(item.price || 0) * Number(item.quantity || 1);
    return totals;
  }, {}), [items]);

  if (!items.length) return <main className="section">{cartNotice && <p className="notice" role="status">{cartNotice}</p>}<div className="empty"><h2>{fr ? 'Votre panier est vide' : 'Your cart is empty'}</h2><Link className="button" to="/catalogue">{fr ? 'Parcourir les produits' : 'Browse products'}</Link></div></main>;

  return <main className="section">
    <div className="section-heading"><div><span className="eyebrow">MARKETPLACE</span><h2>{fr ? 'Votre panier' : 'Your cart'}</h2></div><Link className="outline" to="/catalogue">{fr ? 'Continuer les achats' : 'Continue shopping'}</Link></div>
    {cartNotice && <p className="notice" role="status">{cartNotice}</p>}
    <section className="panel cart-review-panel">
      <h3>{fr ? 'Articles enregistrés' : 'Saved products'}</h3>
      {items.map(item => <article className="cart-row" key={item.id}>
        {item.image_url ? <img src={item.image_url} alt=""/> : <div className="cart-image-placeholder" aria-hidden="true"/>}
        <div className="cart-item-details"><b>{item.name}</b><small>{Number(item.price).toLocaleString()} {item.currency} {fr ? 'l’unité' : 'each'}</small>
          <div className="cart-item-actions"><label>{fr ? 'Quantité' : 'Quantity'}<span className="cart-quantity-control">
            <button type="button" className="cart-quantity-step" aria-label={fr ? 'Diminuer la quantité' : 'Decrease quantity'} disabled={item.quantity <= 1} onClick={() => { setQuantityDrafts(current => { const next = {...current}; delete next[item.id]; return next; }); setItemQuantity(item.id, item.quantity - 1); }}><Minus size={15}/></button>
            <input type="number" min="1" max={item.available_quantity} value={quantityDrafts[item.id] ?? item.quantity} onChange={event => { const value = event.target.value; setQuantityDrafts(current => ({...current, [item.id]: value})); if (value !== '' && Number.isFinite(Number(value))) setItemQuantity(item.id, value); }} onBlur={() => { if (quantityDrafts[item.id] === '') setItemQuantity(item.id, 1); setQuantityDrafts(current => { const next = {...current}; delete next[item.id]; return next; }); }}/>
            <button type="button" className="cart-quantity-step" aria-label={fr ? 'Augmenter la quantité' : 'Increase quantity'} disabled={item.quantity >= item.available_quantity} onClick={() => { setQuantityDrafts(current => { const next = {...current}; delete next[item.id]; return next; }); setItemQuantity(item.id, item.quantity + 1); }}><Plus size={15}/></button>
          </span></label><button type="button" className="text-button cart-remove-button" aria-label={`${fr ? 'Retirer' : 'Remove'} ${item.name}`} title={fr ? 'Retirer du panier' : 'Remove from cart'} onClick={() => removeItem(item.id)}><X size={19}/></button></div>
        </div><b className="cart-line-total">{(item.price * item.quantity).toLocaleString()} {item.currency}</b>
      </article>)}
      <div className="cart-summary-total"><span>{fr ? 'Total estimé' : 'Estimated total'}</span><strong>{Object.entries(totalsByCurrency).map(([currency, total]) => <span key={currency}>{total.toLocaleString()} {currency}</span>)}</strong></div>
      <p className="muted">{fr ? 'Les prix et disponibilités sont fournis par les vendeurs et peuvent changer.' : 'Prices and availability are supplied by sellers and may change.'}</p>
    </section>
  </main>;
}
