import bcrypt from 'bcryptjs';
import Seller from '../models/Seller.js';
import SellerRequest from '../models/SellerRequest.js';
import Customer from '../models/Customer.js';
import Order from '../models/Order.js';
import { imagekit } from '../config/imagekit.js';
import { generateSellerSlug, RESERVED_SLUGS } from '../utils/slug.js';

const AVATAR_FOLDER = '/truedeals/sellers';
const CLIENT_URL = () => (process.env.CLIENT_URL || '').replace(/\/$/, '');

// What the admin sees about a seller. Never the password hash.
export function toSellerView(s) {
  return {
    _id: s._id,
    name: s.name,
    email: s.email,
    slug: s.slug,
    avatarUrl: s.avatarUrl ?? '',
    payout: {
      upiId: s.payout?.upiId ?? '',
      accountHolderName: s.payout?.accountHolderName ?? '',
      accountNumber: s.payout?.accountNumber ?? '',
      ifsc: s.payout?.ifsc ?? '',
    },
    link: `${CLIENT_URL()}/${s.slug}`,
    createdAt: s.createdAt,
  };
}

// Orders placed from one seller's link. Only orders placed while that link was open are counted.
export async function ordersFor(sellerId) {
  return Order.find({ sellerId }).sort({ createdAt: -1 }).lean();
}

// The four numbers shown on a seller's card: signed up, orders, delivered, and rejected (cancelled).
export async function statsFor(sellerId) {
  const customers = await Customer.countDocuments({ referredBy: sellerId });
  const orders = await ordersFor(sellerId);
  return {
    signups: customers,
    orders: orders.length,
    delivered: orders.filter((o) => o.status === 'Delivered').length,
    rejected: orders.filter((o) => o.status === 'Cancelled').length,
  };
}

// GET /api/sellers/resolve/:slug (public). Confirms a seller link exists before the shop opens.
export async function resolve(req, res) {
  const slug = String(req.params.slug).toLowerCase();
  if (RESERVED_SLUGS.includes(slug)) return res.status(404).json({ message: 'Seller link not found' });
  const seller = await Seller.findOne({ slug }).select('name slug avatarUrl').lean();
  if (!seller) return res.status(404).json({ message: 'Seller link not found' });
  res.json({ name: seller.name, slug: seller.slug, avatarUrl: seller.avatarUrl ?? '' });
}

// GET /api/admin/sellers
export async function listAdmin(req, res) {
  const sellers = await Seller.find().sort({ createdAt: -1 }).lean();
  const withStats = await Promise.all(
    sellers.map(async (s) => ({ ...toSellerView(s), stats: await statsFor(s._id) }))
  );
  res.json(withStats);
}

// POST /api/admin/sellers (multipart: name, email, password, optional "image")
export async function create(req, res) {
  const { name, email, password } = req.validated;
  if (await Seller.exists({ email })) {
    return res.status(409).json({ message: 'A seller with this email already exists' });
  }

  let avatarUrl = '';
  let avatarFileId = '';
  if (req.file) {
    const upload = await imagekit.upload({
      file: req.file.buffer,
      fileName: `seller-${Date.now()}.jpg`,
      folder: AVATAR_FOLDER,
    });
    avatarUrl = upload.url;
    avatarFileId = upload.fileId;
  }

  const seller = await Seller.create({
    name,
    email,
    passwordHash: await bcrypt.hash(password, 12),
    slug: await generateSellerSlug(),
    avatarUrl,
    avatarFileId,
  });
  res.status(201).json(toSellerView(seller));
}

// PATCH /api/admin/sellers/:id (multipart: any of name, email, password, removeImage, "image")
export async function update(req, res) {
  const seller = await Seller.findById(req.params.id);
  if (!seller) {
    return res.status(404).json({ message: 'Seller not found' });
  }

  const { name, email, password, removeImage } = req.validated;
  if (email !== undefined && email !== seller.email) {
    if (await Seller.exists({ email, _id: { $ne: seller._id } })) {
      return res.status(409).json({ message: 'Another seller already uses this email' });
    }
    seller.email = email;
  }
  if (name !== undefined) seller.name = name;
  if (password !== undefined) seller.passwordHash = await bcrypt.hash(password, 12);

  if (req.file) {
    const upload = await imagekit.upload({
      file: req.file.buffer,
      fileName: `seller-${Date.now()}.jpg`,
      folder: AVATAR_FOLDER,
    });
    if (seller.avatarFileId) await imagekit.deleteFile(seller.avatarFileId).catch(() => {});
    seller.avatarUrl = upload.url;
    seller.avatarFileId = upload.fileId;
  } else if (removeImage && seller.avatarFileId) {
    await imagekit.deleteFile(seller.avatarFileId).catch(() => {});
    seller.avatarUrl = '';
    seller.avatarFileId = '';
  }

  await seller.save();
  res.json(toSellerView(seller));
}

// DELETE /api/admin/sellers/:id
// The link stops working. Customers already signed up through it stay, without a seller.
export async function remove(req, res) {
  const seller = await Seller.findByIdAndDelete(req.params.id);
  if (!seller) {
    return res.status(404).json({ message: 'Seller not found' });
  }
  await Customer.updateMany({ referredBy: seller._id }, { $set: { referredBy: null } });
  if (seller.avatarFileId) await imagekit.deleteFile(seller.avatarFileId).catch(() => {});
  res.status(204).end();
}

// POST /api/seller-requests (public). Stores the request and a hash of the password.
export async function requestCreate(req, res) {
  const { name, email, password } = req.validated;
  if (await Seller.exists({ email })) {
    return res.status(409).json({ message: 'A seller account already uses this email' });
  }
  await SellerRequest.create({
    name,
    email,
    passwordHash: await bcrypt.hash(password, 12),
  });
  res.status(201).json({
    message: 'Our team will get to you soon, keep checking your email',
  });
}

// GET /api/admin/seller-requests
export async function listRequests(req, res) {
  const requests = await SellerRequest.find().sort({ createdAt: -1 }).limit(300).lean();
  res.json(requests);
}

// PATCH /api/admin/seller-requests/:id/accept
// Creates the seller straight away, using the name, email, and password from the request.
export async function acceptRequest(req, res) {
  const request = await SellerRequest.findById(req.params.id).lean();
  if (!request) return res.status(404).json({ message: 'Request not found' });
  if (request.status !== 'New') {
    return res.status(409).json({ message: 'This request has already been handled' });
  }
  if (!request.passwordHash) {
    return res.status(409).json({
      message: 'This request was sent before passwords were collected. Ask the person to send it again.',
    });
  }
  if (await Seller.exists({ email: request.email })) {
    return res.status(409).json({ message: 'A seller already uses this email' });
  }

  const seller = await Seller.create({
    name: request.name,
    email: request.email,
    passwordHash: request.passwordHash,
    slug: await generateSellerSlug(),
  });
  await SellerRequest.updateOne({ _id: request._id }, { $set: { status: 'Accepted' } });
  res.json({ seller: toSellerView(seller) });
}

// PATCH /api/admin/seller-requests/:id/cancel
export async function cancelRequest(req, res) {
  const request = await SellerRequest.findById(req.params.id).lean();
  if (!request) return res.status(404).json({ message: 'Request not found' });
  if (request.status !== 'New') {
    return res.status(409).json({ message: 'This request has already been handled' });
  }
  await SellerRequest.updateOne({ _id: request._id }, { $set: { status: 'Cancelled' } });
  res.json({ message: 'Request cancelled' });
}

// DELETE /api/admin/seller-requests/:id
export async function deleteRequest(req, res) {
  const request = await SellerRequest.findByIdAndDelete(req.params.id);
  if (!request) return res.status(404).json({ message: 'Request not found' });
  res.status(204).end();
}
