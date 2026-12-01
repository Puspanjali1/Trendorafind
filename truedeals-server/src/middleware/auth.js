import jwt from 'jsonwebtoken';

export const ADMIN_COOKIE = 'admin_token';

// Reads the JWT from the HttpOnly cookie, verifies it, and checks the admin role.
export function requireAdmin(req, res, next) {
  const token = req.cookies?.[ADMIN_COOKIE];
  if (!token) {
    return res.status(401).json({ message: 'Please log in to continue' });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    if (payload.role !== 'admin') {
      return res.status(403).json({ message: 'Admin access required' });
    }
    req.admin = payload;
    return next();
  } catch {
    return res.status(401).json({ message: 'Your session has expired. Please log in again.' });
  }
}
