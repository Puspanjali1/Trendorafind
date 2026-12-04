import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { api } from '../lib/api.js';
import { cartHeaders } from '../lib/cart.js';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [cart, setCart] = useState({ items: [], count: 0, total: 0 });
  const [ready, setReady] = useState(false);

  const refresh = useCallback(async () => {
    try {
      setCart(await api('/cart', { headers: cartHeaders() }));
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
      setCart(data);
      if (successMessage) toast.success(successMessage);
      return data;
    } catch (err) {
      toast.error(err.message);
      throw err;
    }
  }, []);

  // Resolves to true when the item was added, so dialogs know whether to close.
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
      isInCart: (productId) => cart.items.some((i) => i.productId === productId),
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
