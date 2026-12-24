import React from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, supabase } from '../../services/api';
import { useCart } from '../../context/CartContext';
import CameroonPhoneInput, { formatCameroonPhone } from '../../components/common/CameroonPhoneInput';
import { usePreferences } from '../../context/PreferencesContext';

export default function Cart({ session }) {
  const { items, setItemQuantity, removeItem, clearCart } = useCart();
  const { language } = usePreferences();
  const fr=language==='fr';
  const [form, setForm] = useState({ buyer_name: '', buyer_phone: '', message: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [orderReference, setOrderReference] = useState('');
  const [cartNotice, setCartNotice] = useState('');
  const [quantityDrafts, setQuantityDrafts] = useState({});

  useEffect(() => {
    if (!items.length) return;
    let current = true;
    const productIds=items.map(item=>item.id);
    supabase.from('products').select('id').in('id',productIds).eq('status','active').eq('is_available',true)
      .then(({data,error:queryError})=>{
      if (!current) return;
      if(queryError){setCartNotice(queryError.message||'Could not check product availability.');return;}
      const available=new Set((data||[]).map(product=>product.id));
      const ids=productIds.filter(id=>!available.has(id));
      if (ids.length) {
        ids.forEach(removeItem);
        setCartNotice(`${ids.length} unavailable ${ids.length === 1 ? 'product was' : 'products were'} removed from your cart because the listing is no longer available.`);
      }
    }).catch(error=>{if(current)setCartNotice(error.message||'Could not check product availability.');});
    return () => { current = false; };
  }, [items, removeItem]);

  const totalsByCurrency = useMemo(() => items.reduce((totals, item) => {
    const currency = item.currency || 'XAF';
    totals[currency] = (totals[currency] || 0) + Number(item.price || 0) * Number(item.quantity || 1);
    return totals;
  }, {}), [items]);

  useEffect(() => {
    if (!session) return;
    setForm(current => ({
      ...current,
      buyer_name: current.buyer_name || session.user.user_metadata?.full_name || ''
    }));
  }, [session]);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const result = await api('/order-requests', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          buyer_phone: formatCameroonPhone(form.buyer_phone),
          items: items.map(item => ({ product_id: item.id, quantity: item.quantity }))
        })
      });
      setOrderReference(result.order_reference);
      clearCart();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  if (orderReference) {
    return (
      <main className="section">
        <div className="panel checkout-confirmation">
          <span className="eyebrow">REQUEST SUBMITTED</span>
          <h2>We received your order request</h2>
          <p>Reference: <b>{orderReference}</b></p>
          <p className="muted">This is a request for seller confirmation, not a completed or paid order. Stock is not reserved. Our team will contact you about availability and payment.</p>
          <Link className="button" to="/catalogue">Continue shopping</Link>
        </div>
      </main>
    );
  }

  if (!items.length) {
    return (
      <main className="section">
        {cartNotice && <p className="notice" role="status">{cartNotice}</p>}
        <div className="empty">
          <h2>Your cart is empty</h2>
          <Link className="button" to="/catalogue">Browse products</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="section">
      <div className="section-heading">
        <div>
          <span className="eyebrow">MARKETPLACE</span>
          <h2>Your cart</h2>
        </div>
        <Link className="outline" to="/catalogue">Continue shopping</Link>
      </div>

      {cartNotice && <p className="notice" role="status">{cartNotice}</p>}

      <div className="checkout-layout">
        <section className="panel">
          <h3>Items requested</h3>
          {items.map(item => (
            <article className="cart-row" key={item.id}>
              {item.image_url
                ? <img src={item.image_url} alt="" />
                : <div className="cart-image-placeholder" aria-hidden="true" />}
              <div className="cart-item-details">
                <b>{item.name}</b>
                <small>{item.price.toLocaleString()} {item.currency} each</small>
                <div className="cart-item-actions">
                  <label>
                    {fr?'Quantit\u00e9':'Quantity'}
                    <span className="cart-quantity-control">
                    <button type="button" className="cart-quantity-step" aria-label={fr?'Diminuer la quantit\u00e9':'Decrease quantity'} title={fr?'Diminuer':'Decrease'} disabled={item.quantity<=1} onClick={()=>{setQuantityDrafts(current=>{const next={...current};delete next[item.id];return next;});setItemQuantity(item.id,item.quantity-1);}}><Minus size={15}/></button>
                    <input
                      type="number"
                      min="1"
                      max={item.available_quantity}
                      value={quantityDrafts[item.id] ?? item.quantity}
                      onChange={event => {
                        const value=event.target.value;
                        setQuantityDrafts(current=>({...current,[item.id]:value}));
                        if(value!==''&&Number.isFinite(Number(value)))setItemQuantity(item.id,value);
                      }}
                      onBlur={() => {
                        if(quantityDrafts[item.id]==='')setItemQuantity(item.id,1);
                        setQuantityDrafts(current=>{const next={...current};delete next[item.id];return next;});
                      }}
                    />
                    <button type="button" className="cart-quantity-step" aria-label={fr?'Augmenter la quantit\u00e9':'Increase quantity'} title={fr?'Augmenter':'Increase'} disabled={item.quantity>=item.available_quantity} onClick={()=>{setQuantityDrafts(current=>{const next={...current};delete next[item.id];return next;});setItemQuantity(item.id,item.quantity+1);}}><Plus size={15}/></button>
                    </span>
                  </label>
                  <button type="button" className="text-button cart-remove-button" aria-label={`Remove ${item.name} from cart`} title="Remove from cart" onClick={() => removeItem(item.id)}><X size={19}/></button>
                </div>
              </div>
              <b className="cart-line-total">{(item.price * item.quantity).toLocaleString()} {item.currency}</b>
            </article>
          ))}
          <div className="cart-summary-total"><span>Estimated total</span><strong>{Object.entries(totalsByCurrency).map(([currency,total])=><span key={currency}>{total.toLocaleString()} {currency}</span>)}</strong></div>
          <p className="muted">Totals are grouped by currency and are estimates. Sellers must confirm availability, final pricing, and delivery before a sale is recorded.</p>
        </section>

        <form className="panel auth checkout-form" onSubmit={submit}>
          <h3>Contact details</h3>
          <label>Name<input required minLength="2" maxLength="100" value={form.buyer_name} onChange={event => setForm({ ...form, buyer_name: event.target.value })} /></label>
          <label>Phone / WhatsApp<CameroonPhoneInput required value={form.buyer_phone} onChange={buyer_phone => setForm({ ...form, buyer_phone })} /></label>
          <label>Note for the sellers<textarea maxLength="1800" value={form.message} onChange={event => setForm({ ...form, message: event.target.value })} placeholder="Delivery location or other requirements" /></label>
          {error && <p className="notice" role="alert">{error}</p>}
          <p className="muted">Submitting creates enquiries for the products in your cart. It does not charge you or reserve stock.</p>
          <button className="button full" disabled={busy}>{busy ? 'Submitting request...' : 'Submit order request'}</button>
          {!session && <p className="cart-account-links">Already have an account? <Link to="/account">Sign in</Link><span aria-hidden="true"> · </span><Link to="/account?mode=register">Create a buyer account</Link></p>}
        </form>
      </div>
    </main>
  );
}
