import crypto from 'crypto';
import Seller from '../models/Seller.js';

const ALPHABET = 'abcdefghijklmnopqrstuvwxyz0123456789';

// Words that are already routes in the shop. A seller code can never be one of these.
export const RESERVED_SLUGS = [
  'login', 'signup', 'account', 'cart', 'track', 'product', 'admin', 'seller', 'share', 'api', 'help',
];

function randomCode() {
  const bytes = crypto.randomBytes(4);
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('');
}

// Creates a 4-character code that no seller has and that isn't a reserved route.
export async function generateSellerSlug() {
  for (let attempt = 0; attempt < 50; attempt++) {
    const code = randomCode();
    if (RESERVED_SLUGS.includes(code)) continue;
    if (!(await Seller.exists({ slug: code }))) return code;
  }
  throw new Error('Could not create a unique seller code');
}
