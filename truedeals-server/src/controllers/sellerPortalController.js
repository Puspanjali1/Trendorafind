import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import Seller from '../models/Seller.js';
import { imagekit } from '../config/imagekit.js';
import { SELLER_COOKIE } from '../middleware/auth.js';
import { cookieBase } from '../utils/cookies.js';
import { ordersFor, statsFor, toSellerView } from './sellerController.js';

const SESSION_MS = 7 * 24 * 60 * 60 * 1000;
const AVATAR_FOLDER = '/truedeals/sellers';

// POST /api/seller/login (email and password set by the admin)
export async function login(req, res) {
  const { email, password } = req.validated;
  const seller = await Seller.findOne({ email });
  const valid = seller && (await bcrypt.compare(password, seller.passwordHash));
  if (!valid) {
    return res.status(401).json({ message: 'Incorrect email or password' });
  }

  const token = jwt.sign({ sub: seller._id.toString(), role: 'seller' }, process.env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: '7d',
  });
  res.cookie(SELLER_COOKIE, token, { ...cookieBase(), maxAge: SESSION_MS });
  res.json(toSellerView(seller));
}

// POST /api/seller/logout
export function logout(req, res) {
  res.clearCookie(SELLER_COOKIE, cookieBase());
  res.status(204).end();
}

// GET /api/seller/me  (profile, link, and stats)
export async function me(req, res) {
  const seller = await Seller.findById(req.seller.id);
  if (!seller) return res.status(401).json({ message: 'Please log in to continue' });
  res.json({ ...toSellerView(seller), stats: await statsFor(seller._id) });
}

// PATCH /api/seller/profile  body: { name?, email? }
export async function updateProfile(req, res) {
  const seller = await Seller.findById(req.seller.id);
  if (!seller) return res.status(401).json({ message: 'Please log in to continue' });

  const { name, email } = req.validated;
  if (email !== undefined && email !== seller.email) {
    if (await Seller.exists({ email, _id: { $ne: seller._id } })) {
      return res.status(409).json({ message: 'That email is already used by another seller' });
    }
    seller.email = email;
  }
  if (name !== undefined) seller.name = name;

  await seller.save();
  res.json({ ...toSellerView(seller), stats: await statsFor(seller._id) });
}

// POST /api/seller/avatar (multipart: "avatar")
export async function uploadAvatar(req, res) {
  if (!req.file) return res.status(400).json({ message: 'Choose a photo to upload' });
  const seller = await Seller.findById(req.seller.id);
  if (!seller) return res.status(401).json({ message: 'Please log in to continue' });

  const upload = await imagekit.upload({
    file: req.file.buffer,
    fileName: `seller-${seller._id}-${Date.now()}.jpg`,
    folder: AVATAR_FOLDER,
  });
  if (seller.avatarFileId) await imagekit.deleteFile(seller.avatarFileId).catch(() => {});
  seller.avatarUrl = upload.url;
  seller.avatarFileId = upload.fileId;
  await seller.save();

  res.json({ ...toSellerView(seller), stats: await statsFor(seller._id) });
}

// GET /api/seller/orders  (orders from this seller's link, without addresses or phone numbers)
export async function orders(req, res) {
  const list = await ordersFor(req.seller.id);
  res.json(
    list.map((o) => ({
      orderId: o.orderId,
      customerName: o.customerName,
      productName: o.productName,
      productImage: o.productImage,
      quantity: o.quantity,
      totalPrice: o.totalPrice,
      status: o.status,
      createdAt: o.createdAt,
      confirmedAt: o.confirmedAt,
      deliveredAt: o.deliveredAt,
      cancelledAt: o.cancelledAt,
      statusUpdatedAt: o.statusUpdatedAt,
    }))
  );
}

// PATCH /api/seller/payout  body: { upiId, accountHolderName, accountNumber, ifsc } (empty clears a field)
export async function updatePayout(req, res) {
  const seller = await Seller.findById(req.seller.id);
  if (!seller) return res.status(401).json({ message: 'Please log in to continue' });

  const data = req.validated;
  for (const key of ['upiId', 'accountHolderName', 'accountNumber', 'ifsc']) {
    if (data[key] !== undefined) seller.payout[key] = data[key];
  }
  await seller.save();
  res.json({ ...toSellerView(seller), stats: await statsFor(seller._id) });
}
