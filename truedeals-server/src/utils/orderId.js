import crypto from 'crypto';

// Produces IDs such as "TD-3F9A0C1E". Uniqueness is enforced by a unique index
// on Order.orderId, and the controller retries on the rare collision.
export function generateOrderId() {
  return `TD-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}
