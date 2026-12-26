import React from 'react';
import { ShoppingCart } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useState } from 'react';
import { useCart } from '../../context/CartContext';
import ProductImageCarousel from './ProductImageCarousel';
import { usePreferences } from '../../context/PreferencesContext';
import { categoryLabel } from '../../services/categoryLabels';

export default function ProductCard({ product }) {
  const { addItem } = useCart();
  const { language } = usePreferences();
  const [message, setMessage] = useState('');
  function addToCart() {
    try {
      addItem(product);
      setMessage('Added to cart.');
    } catch (error) {
      setMessage(error.message);
    }
  }

  return <article className="product">
    <div className="product-image-frame"><ProductImageCarousel images={[product.image_url,...(product.images||[])]} alt={product.name} autoRotate={false}/></div>
    <div className="product-info"><span className="product-image-badge">{categoryLabel(product.category, language)||'Marketplace'}</span><h3>{product.name}</h3><small className="product-identifier">Product ID: {product.product_code||product.id}</small><b>{Number(product.price).toLocaleString()} {product.currency || 'XAF'}</b><p>{product.description || 'Contact us for more information.'}</p><Link className="button full" to={`/products/${product.id}`}>View & enquire</Link><button type="button" className="outline full cart-add" disabled={!product.quantity} onClick={addToCart}><ShoppingCart size={15}/>{product.quantity ? 'Add to cart' : 'Out of stock'}</button>{message&&<small className="cart-feedback" role="status">{message}</small>}</div>
  </article>;
}
