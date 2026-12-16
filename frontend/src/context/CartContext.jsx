import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../api/client';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);

const EMPTY_CART = {
  items: [],
  summary: { itemCount: 0, subtotal: 0, discountTotal: 0, deliveryCharge: 0, totalAmount: 0, freeDeliveryThreshold: 600 },
};

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [cart, setCart] = useState(EMPTY_CART);
  const [cartLoading, setCartLoading] = useState(false);

  const fetchCart = useCallback(async () => {
    if (!user) {
      setCart(EMPTY_CART);
      return;
    }
    try {
      setCartLoading(true);
      const { data } = await api.get('/cart');
      setCart(data);
    } catch {
      setCart(EMPTY_CART);
    } finally {
      setCartLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  const addToCart = async (productId, weight, quantity = 1) => {
    const { data } = await api.post('/cart/items', { productId, weight, quantity });
    setCart(data);
    return data;
  };

  const updateQuantity = async (cartItemId, quantity) => {
    const { data } = await api.put(`/cart/items/${cartItemId}`, { quantity });
    setCart(data);
    return data;
  };

  const removeItem = async (cartItemId) => {
    const { data } = await api.delete(`/cart/items/${cartItemId}`);
    setCart(data);
    return data;
  };

  const clearCartState = () => setCart(EMPTY_CART);

  return (
    <CartContext.Provider
      value={{ cart, cartLoading, fetchCart, addToCart, updateQuantity, removeItem, clearCartState }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
