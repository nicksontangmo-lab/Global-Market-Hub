import React from 'react';
import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const CartContext = createContext(null);
const storageKey = 'global-market-hub-cart';

function readStoredItems() {
  try {
    const stored = localStorage.getItem(storageKey);
    const items = stored ? JSON.parse(stored) : [];
    return Array.isArray(items)
      ? items.filter(item => typeof item?.id === 'string' && !/^(demo-|preview-|frontend-preview)/i.test(item.id))
      : [];
  } catch (error) {
    console.warn('Could not restore the saved cart; starting with an empty cart.', error);
    return [];
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(readStoredItems);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(items));
    } catch (error) {
      console.warn('Could not save the cart in this browser.', error);
    }
  }, [items]);

  function addItem(product) {
    if (!product.quantity || product.quantity < 1) {
      throw new Error('This product is currently out of stock.');
    }

    setItems(current => {
      const existing = current.find(item => item.id === product.id);
      if (existing) {
        return current.map(item => item.id === product.id
          ? { ...item, quantity: Math.min(item.quantity + 1, product.quantity) }
          : item);
      }

      return [...current, {
        id: product.id,
        name: product.name,
        price: Number(product.price),
        currency: product.currency || 'XAF',
        image_url: product.image_url,
        seller_id: product.seller_id,
        quantity: 1,
        available_quantity: product.quantity
      }];
    });
  }

  function setItemQuantity(id, quantity) {
    setItems(current => current.map(item => item.id === id
      ? { ...item, quantity: Math.max(1, Math.min(Number(quantity) || 1, item.available_quantity)) }
      : item));
  }

  function removeItem(id) {
    setItems(current => current.filter(item => item.id !== id));
  }

  function clearCart() {
    setItems([]);
  }

  const value = useMemo(() => ({
    items,
    itemCount: items.reduce((total, item) => total + item.quantity, 0),
    addItem,
    setItemQuantity,
    removeItem,
    clearCart
  }), [items]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const cart = useContext(CartContext);
  if (!cart) throw new Error('useCart must be used within a CartProvider');
  return cart;
}
