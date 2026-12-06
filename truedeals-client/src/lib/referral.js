// Words that are already shop pages. A seller code can never be one of these.
export const RESERVED_PATHS = ['login', 'signup', 'account', 'cart', 'track', 'product', 'admin', 'seller', 'share', 'api', 'help'];

const KEY = 'truedeals_referral';
const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000;

// "/x23g/cart" -> "x23g". Returns null for normal shop pages.
export function slugFromPath(pathname) {
  const first = pathname.split('/')[1] ?? '';
  if (!first || RESERVED_PATHS.includes(first)) return null;
  return /^[a-z0-9]{4}$/.test(first) ? first : null;
}

// Remembers which seller link brought this browser in, for 30 days.
export function saveReferral(slug) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ slug, at: Date.now() }));
  } catch {
    // Storage blocked. Signups then won't be credited to a seller.
  }
}

export function currentReferral() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved && Date.now() - saved.at < THIRTY_DAYS) return saved.slug;
  } catch {
    // Ignore unreadable storage.
  }
  return '';
}

// Where to send someone after they log in or sign up.
// Keeps the seller code if the visitor is on a seller's link, so they return to that link.
export function afterAuthPath(nextParam, fallback = '/account') {
  const isSafe = typeof nextParam === 'string' && nextParam.startsWith('/') && !nextParam.startsWith('//');
  const slug = slugFromPath(window.location.pathname);

  if (!slug) return isSafe ? nextParam : fallback;

  // On a seller link with no specific page requested, return to the seller's shop.
  const target = isSafe ? nextParam : '/';
  if (target === `/${slug}` || target.startsWith(`/${slug}/`)) return target;
  return target === '/' ? `/${slug}` : `/${slug}${target}`;
}

// The seller code in the current address, or '' on the main shop.
export function currentSellerSlug() {
  return slugFromPath(window.location.pathname) ?? '';
}

// Adds the seller code to a shop address when the visitor is on a seller's link.
export function shopPath(path = '/') {
  const slug = currentSellerSlug();
  if (!slug) return path;
  if (path === '/') return `/${slug}`;
  if (path === `/${slug}` || path.startsWith(`/${slug}/`)) return path;
  return `/${slug}${path}`;
}
