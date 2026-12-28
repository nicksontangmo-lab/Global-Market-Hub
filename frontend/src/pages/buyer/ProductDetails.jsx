import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import ProductGallery from '../../components/products/ProductGallery';
import { useCart } from '../../context/CartContext';
import { usePreferences } from '../../context/PreferencesContext';
import { categoryLabel } from '../../services/categoryLabels';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export default function ProductDetails() {
  const { id } = useParams();
  const { language } = usePreferences();
  const { addItem } = useCart();
  const [product, setProduct] = useState(null);
  const [message, setMessage] = useState('');
  const [cartMessage, setCartMessage] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    setProduct(null);
    setMessage('');
    if (!isSupabaseConfigured) {
      setMessage('Product listings are currently unavailable. Please try again later.');
      setLoading(false);
      return undefined;
    }
    let current = true;
    supabase.from('products').select('*').eq('id', id).eq('status', 'active').eq('is_available', true).maybeSingle()
      .then(({ data, error }) => {
        if (!current) return;
        if (error) setMessage(`Could not load this product: ${error.message}`);
        else if (!data) setMessage('This product is unavailable or no longer listed.');
        else setProduct(data);
        setLoading(false);
      }).catch(error => {
        if (current) {
          setMessage(`Could not load this product: ${error.message || 'Please try again later.'}`);
          setLoading(false);
        }
      });
    return () => { current = false; };
  }, [id]);

  function addToCart() {
    try { addItem(product); setCartMessage('Added to cart.'); }
    catch (error) { setCartMessage(error.message); }
  }

  if (loading) return <main className="section"><LoadingSpinner label="Loading product..." /></main>;
  if (!product) return <main className="section"><p className="notice" role="alert">{message}</p></main>;
  return <main className="section product-detail"><div className="panel"><ProductGallery product={product}/><div><small className="eyebrow">{categoryLabel(product.category, language)}</small><h2>{product.name}</h2><b>{Number(product.price).toLocaleString()} {product.currency}</b><p>{product.description}</p><button type="button" className="button" disabled={!product.quantity} onClick={addToCart}>{product.quantity ? 'Add to cart' : 'Out of stock'}</button>{cartMessage&&<p className="muted" role="status">{cartMessage}</p>}</div></div></main>;
}
