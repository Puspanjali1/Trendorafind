import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { api } from '../lib/api.js';
import { cartHeaders } from '../lib/cart.js';

const CartContext = createContext(null);

// Last known cart, kept in the browser so it shows straight away after a refresh or restart.
const CACHE_KEY = 'truedeals_cart_cache';
const EMPTY_CART = { items: [], count: 0, total: 0 };
function readCachedCart() {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY)) ?? EMPTY_CART;
  } catch {
    return EMPTY_CART;
  }
}

export function CartProvider({ children }) {
  const [cart, setCart] = useState(readCachedCart);

  // Updates the screen and the saved copy together.
  const saveCart = useCallback((data) => {
    setCart(data);
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(data));
    } catch {
      // Storage is full or blocked. The cart still works, it just won't persist.
    }
  }, []);
  const [ready, setReady] = useState(false);

  const refresh = useCallback(async () => {
    try {
      saveCart(await api('/cart', { headers: cartHeaders() }));
    } catch {
      // Keep the last known cart if the server can't be reached.
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Sends a change to the server and stores the cart the server returns.
  const mutate = useCallback(async (path, options, successMessage) => {
    try {
      const data = await api(path, { ...options, headers: cartHeaders() });
      saveCart(data);
      if (successMessage) toast.success(successMessage);
      return data;
    } catch (err) {
      toast.error(err.message);
      throw err;
    }
  }, []);

  // Resolves to true when the item was added.
  const addToCart = useCallback(
    (product, { quantity = 1, size = '', color = '' } = {}) =>
      mutate(
        '/cart/items',
        { method: 'POST', body: { productId: product._id, quantity, size, color } },
        'Added to cart'
      )
        .then(() => true)
        .catch(() => false),
    [mutate]
  );

  const setQuantity = useCallback(
    (lineId, quantity) =>
      mutate(`/cart/items/${lineId}`, { method: 'PATCH', body: { quantity } }).catch(() => {}),
    [mutate]
  );

  const removeItem = useCallback(
    (lineId) => mutate(`/cart/items/${lineId}`, { method: 'DELETE' }, 'Removed from cart').catch(() => {}),
    [mutate]
  );

  const value = useMemo(
    () => ({
      cart,
      count: cart.count,
      ready,
      refresh,
      addToCart,
      setQuantity,
      removeItem,
      // The cart line for one product in one color and size, or undefined.
      findLine: (productId, color = '', size = '') =>
        cart.items.find((i) => i.productId === productId && (i.color || '') === color && (i.size || '') === size),
    }),
    [cart, ready, refresh, addToCart, setQuantity, removeItem]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
