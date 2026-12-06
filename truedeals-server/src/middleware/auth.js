import jwt from 'jsonwebtoken';

// Admin and customer sessions use separate cookies, so one never grants access to the other.
export const ADMIN_COOKIE = 'admin_token';
export const CUSTOMER_COOKIE = 'customer_token';
export const SELLER_COOKIE = 'seller_token';

function readToken(req, cookieName, role) {
  const token = req.cookies?.[cookieName];
  if (!token) return null;
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    return payload.role === role ? payload : null;
  } catch {
    return null;
  }
}

export function requireAdmin(req, res, next) {
  const payload = readToken(req, ADMIN_COOKIE, 'admin');
  if (!payload) {
    return res.status(401).json({ message: 'Please log in to continue' });
  }
  req.admin = payload;
  next();
}

// Customers must be logged in to place orders, manage orders, and raise tickets.
export function requireCustomer(req, res, next) {
  const payload = readToken(req, CUSTOMER_COOKIE, 'customer');
  if (!payload) {
    return res.status(401).json({ message: 'Please log in to continue', code: 'LOGIN_REQUIRED' });
  }
  req.customer = { id: payload.sub };
  next();
}

// Sellers sign in to their own portal to see their link and stats.
export function requireSeller(req, res, next) {
  const payload = readToken(req, SELLER_COOKIE, 'seller');
  if (!payload) {
    return res.status(401).json({ message: 'Please log in to continue' });
  }
  req.seller = { id: payload.sub };
  next();
}
