import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import Customer from '../models/Customer.js';
import Seller from '../models/Seller.js';
import { CUSTOMER_COOKIE } from '../middleware/auth.js';
import { cookieBase } from '../utils/cookies.js';

const SESSION_MS = 7 * 24 * 60 * 60 * 1000;

// A profile is complete once it has a mobile number, a delivery address, and a pincode.
export function isProfileComplete(c) {
  return Boolean(c.mobileNumber && c.address?.trim().length >= 10 && /^\d{6}$/.test(c.pincode || ''));
}

// Only the fields the customer may see. Never the password hash.
export function toProfile(c) {
  return {
    _id: c._id,
    name: c.name,
    email: c.email,
    mobileNumber: c.mobileNumber,
    address: c.address ?? '',
    pincode: c.pincode ?? '',
    avatarUrl: c.avatarUrl ?? '',
    profileComplete: isProfileComplete(c),
  };
}

function startSession(res, customer) {
  const token = jwt.sign({ sub: customer._id.toString(), role: 'customer' }, process.env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: '7d',
  });
  res.cookie(CUSTOMER_COOKIE, token, { ...cookieBase(), maxAge: SESSION_MS });
}

// POST /api/auth/signup
export async function signup(req, res) {
  const { name, email, mobileNumber, password, referralSlug } = req.validated;
  // Credit the seller whose link was used, if the code belongs to a real seller.
  const seller = referralSlug ? await Seller.findOne({ slug: referralSlug.toLowerCase() }).select('_id').lean() : null;

  if (await Customer.exists({ email })) {
    return res.status(409).json({ message: 'An account with this email already exists. Please log in.' });
  }

  const customer = await Customer.create({
    name,
    email,
    mobileNumber,
    passwordHash: await bcrypt.hash(password, 12),
    referredBy: seller?._id ?? null,
  });

  startSession(res, customer);
  res.status(201).json(toProfile(customer));
}

// POST /api/auth/login
export async function login(req, res) {
  const { email, password } = req.validated;

  const customer = await Customer.findOne({ email });
  const valid = customer && (await bcrypt.compare(password, customer.passwordHash));
  // Same message for an unknown email and a wrong password, so accounts can't be guessed.
  if (!valid) {
    return res.status(401).json({ message: 'Incorrect email or password' });
  }

  customer.lastLoginAt = new Date();
  await customer.save();
  startSession(res, customer);
  res.json(toProfile(customer));
}

// POST /api/auth/logout
export function logout(req, res) {
  res.clearCookie(CUSTOMER_COOKIE, cookieBase());
  res.status(204).end();
}

// GET /api/auth/me. Tells the app whether someone is logged in.
export async function me(req, res) {
  const customer = await Customer.findById(req.customer.id);
  if (!customer) {
    res.clearCookie(CUSTOMER_COOKIE, cookieBase());
    return res.status(401).json({ message: 'Please log in to continue', code: 'LOGIN_REQUIRED' });
  }
  res.json(toProfile(customer));
}
