const CART_KEY = 'truedeals_cart_id';

// A random ID identifies this browser's cart. No login is needed.
export function getCartId() {
  let id = localStorage.getItem(CART_KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(CART_KEY, id);
  }
  return id;
}

export const cartHeaders = () => ({ 'X-Cart-Id': getCartId() });
