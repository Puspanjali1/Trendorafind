import PromoCode from '../models/PromoCode.js';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

// How long a code works, from the moment the admin saves it. "once" has no time limit.
export const PROMO_VALIDITY_MS = {
  '1h': HOUR,
  '5h': 5 * HOUR,
  '15h': 15 * HOUR,
  '24h': 24 * HOUR,
  '1d': DAY,
  '3d': 3 * DAY,
  '7d': 7 * DAY,
  '10d': 10 * DAY,
  once: null,
};

export const PROMO_VALIDITY_VALUES = Object.keys(PROMO_VALIDITY_MS);

// Active, Expired, or Used (single-use codes that have been used).
export function promoStatus(promo, now = new Date()) {
  if (promo.singleUse) return promo.usedCount >= 1 ? 'Used' : 'Active';
  return promo.expiresAt && new Date(promo.expiresAt) <= now ? 'Expired' : 'Active';
}

// Looks up a code the customer typed and checks it can be used now.
export async function findUsablePromo(code) {
  const promo = await PromoCode.findOne({ code: String(code).trim().toUpperCase() }).lean();
  if (!promo) return { error: 'This promo code is not valid' };
  const status = promoStatus(promo);
  if (status === 'Used') return { error: 'This promo code has already been used' };
  if (status === 'Expired') return { error: 'This promo code has expired' };
  return { promo };
}

// The discount in rupees. It can never be more than the cart subtotal.
export function discountFor(promo, subtotal) {
  return Math.min(promo.discountAmount, subtotal);
}

// Builds the expiry for a validity choice. "once" codes don't expire by time.
export function expiryFor(validity, now = new Date()) {
  const ms = PROMO_VALIDITY_MS[validity];
  return ms === null || ms === undefined ? null : new Date(now.getTime() + ms);
}
