import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import Admin from '../models/Admin.js';
import { ADMIN_COOKIE } from '../middleware/auth.js';

const isProd = process.env.NODE_ENV === 'production';
const SESSION_MS = 24 * 60 * 60 * 1000;

// In production the API and client usually run on different domains, which needs
// SameSite=None and Secure. In development, Vite's proxy keeps requests same-origin.
const cookieBase = () => ({
  httpOnly: true,
  secure: isProd,
  sameSite: isProd ? 'none' : 'lax',
  path: '/',
});

export async function login(req, res) {
  const { email, password } = req.validated;

  const admin = await Admin.findOne({ email });
  const valid = admin && (await bcrypt.compare(password, admin.passwordHash));

  // Same message for unknown email and wrong password, so accounts can't be enumerated.
  if (!valid) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }

  const token = jwt.sign(
    { sub: admin._id.toString(), role: 'admin' },
    process.env.JWT_SECRET,
    { algorithm: 'HS256', expiresIn: '1d' }
  );

  res.cookie(ADMIN_COOKIE, token, { ...cookieBase(), maxAge: SESSION_MS });
  res.json({ email: admin.email });
}

export function logout(req, res) {
  res.clearCookie(ADMIN_COOKIE, cookieBase());
  res.status(204).end();
}

export function me(req, res) {
  res.json({ id: req.admin.sub, role: req.admin.role });
}

// PATCH /api/admin/account  body: { currentPassword, newEmail?, newPassword? }
export async function updateAccount(req, res) {
  const { currentPassword, newEmail, newPassword } = req.validated;

  const admin = await Admin.findById(req.admin.sub);
  if (!admin) {
    return res.status(404).json({ message: 'Admin account not found' });
  }

  // 400 (not 401) so the client doesn't treat a wrong password as an expired session.
  const valid = await bcrypt.compare(currentPassword, admin.passwordHash);
  if (!valid) {
    return res.status(400).json({ message: 'Current password is incorrect' });
  }

  if (newEmail) admin.email = newEmail;
  if (newPassword) admin.passwordHash = await bcrypt.hash(newPassword, 12);
  await admin.save();

  res.json({ email: admin.email, message: 'Account updated successfully' });
}
