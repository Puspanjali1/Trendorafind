import Order from '../models/Order.js';
import Product from '../models/Product.js';
import Cart from '../models/Cart.js';
import Seller from '../models/Seller.js';
import PromoCode from '../models/PromoCode.js';
import { discountFor, findUsablePromo } from '../utils/promo.js';
import Customer from '../models/Customer.js';
import { generateOrderId } from '../utils/orderId.js';
import { resolveVariant } from '../utils/variants.js';
import { isProfileComplete } from './customerAuthController.js';
import {
  CANCEL_WINDOW_MS,
  RETURN_WINDOW_MS,
  ORDER_ID_RE,
  ORDER_STATUSES,
} from '../utils/constants.js';

const CANCEL_EXPIRED_MSG =
  'You cannot cancel this order now. The 2-hour cancellation period has expired.';

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Retries a few times if a generated order ID collides with an existing one.
async function createWithUniqueId(fields, attempts = 3) {
  for (let i = 0; i < attempts; i++) {
    try {
      return await Order.create({ ...fields, orderId: generateOrderId() });
    } catch (err) {
      if (err.code !== 11000 || i === attempts - 1) throw err;
    }
  }
}

// Order lines. Older orders stored one product in the summary fields, so fall back to those.
function itemsOf(o) {
  if (o.items?.length) return o.items;
  return [
    {
      productId: o.productId,
      productName: o.productName,
      productImage: o.productImage,
      quantity: o.quantity,
      priceAtPurchase: o.priceAtPurchase,
      size: '',
      color: '',
    },
  ];
}

// Summary fields kept on the order so lists and older screens still work.
function summarize(items) {
  const first = items[0];
  return {
    productId: first.productId,
    productName: items.length === 1 ? first.productName : `${first.productName} +${items.length - 1} more`,
    productImage: first.productImage,
    quantity: items.reduce((sum, i) => sum + i.quantity, 0),
    priceAtPurchase: first.priceAtPurchase,
    totalPrice: items.reduce((sum, i) => sum + i.priceAtPurchase * i.quantity, 0),
  };
}

// Places an order for a logged-in customer. Name, mobile, address, and pincode are copied
// from the profile at this moment, so later profile edits don't change past orders.
// The seller credited with an order: the link the customer is on right now, otherwise the seller who
// brought them in at signup.
async function sellerForOrder(referralSlug, customer) {
  if (referralSlug) {
    const seller = await Seller.findOne({ slug: referralSlug.toLowerCase() }).select('_id').lean();
    if (seller) return seller._id;
  }
  // Orders are only credited to a seller when they are placed from that seller's link.
  return null;
}

async function placeOrder(customer, items, sellerId = null, pricing = {}) {
  const discountAmount = pricing.discountAmount ?? 0;
  const subtotal = summarize(items).totalPrice;
  return createWithUniqueId({
    customerId: customer._id,
    sellerId,
    customerName: customer.name,
    mobileNumber: customer.mobileNumber,
    address: customer.address,
    pincode: customer.pincode,
    items,
    status: 'Ordered',
    ...summarize(items),
    totalPrice: subtotal - discountAmount,
    promoCode: pricing.promoCode ?? '',
    discountAmount,
  });
}

// Returns the customer, or responds with a message asking them to finish their profile.
async function loadCompleteCustomer(customerId, res) {
  const customer = await Customer.findById(customerId);
  if (!customer) {
    res.status(401).json({ message: 'Please log in to continue', code: 'LOGIN_REQUIRED' });
    return null;
  }
  if (!isProfileComplete(customer)) {
    res.status(409).json({
      message: 'Add your mobile number, delivery address, and pincode in your profile before ordering',
      code: 'PROFILE_INCOMPLETE',
    });
    return null;
  }
  return customer;
}

// What the customer sees right after placing an order.
function receipt(order) {
  return {
    orderId: order.orderId,
    status: order.status,
    totalPrice: order.totalPrice,
    itemCount: order.items.length,
    createdAt: order.createdAt,
  };
}

// Full details for one order. Used by order lookups and the customer's order list.
export function toCustomerView(o) {
  const cancelDeadline = new Date(new Date(o.createdAt).getTime() + CANCEL_WINDOW_MS);
  const returnDeadline = o.deliveredAt
    ? new Date(new Date(o.deliveredAt).getTime() + RETURN_WINDOW_MS)
    : null;
  return {
    orderId: o.orderId,
    customerName: o.customerName,
    address: o.address,
    pincode: o.pincode ?? '',
    items: itemsOf(o),
    productName: o.productName,
    productImage: o.productImage,
    quantity: o.quantity,
    priceAtPurchase: o.priceAtPurchase,
    totalPrice: o.totalPrice,
    status: o.status,
    createdAt: o.createdAt,
    confirmedAt: o.confirmedAt,
    cancelledAt: o.cancelledAt,
    statusUpdatedAt: o.statusUpdatedAt,
    deliveredAt: o.deliveredAt,
    returnRequest: o.returnRequest ?? null,
    cancelDeadline,
    canCancel: o.status === 'Ordered' && Date.now() < cancelDeadline.getTime(),
    returnDeadline,
    canReturn:
      o.status === 'Delivered' &&
      !o.returnRequest &&
      Boolean(returnDeadline) &&
      Date.now() < returnDeadline.getTime(),
  };
}

// Short summary for the mobile-number lookup. The address is left out on purpose.
function toSummary(o) {
  return {
    orderId: o.orderId,
    productName: o.productName,
    productImage: o.productImage,
    quantity: o.quantity,
    totalPrice: o.totalPrice,
    status: o.status,
    createdAt: o.createdAt,
  };
}

// POST /api/orders (customer must be logged in)
export async function create(req, res) {
  const customer = await loadCompleteCustomer(req.customer.id, res);
  if (!customer) return;

  const { productId, quantity, size, color, referralSlug } = req.validated;

  // The price comes from the database, never from the request body.
  const product = await Product.findById(productId).lean();
  if (!product) {
    return res.status(404).json({ message: 'This product is no longer available' });
  }

  const variant = resolveVariant(product, { size, color });
  if (variant.error) {
    return res.status(400).json({ message: variant.error });
  }

  const sellerId = await sellerForOrder(referralSlug, customer);
  const order = await placeOrder(customer, [
    {
      productId: product._id,
      productName: product.name,
      productImage: variant.image,
      quantity,
      priceAtPurchase: product.price,
      size: variant.size,
      color: variant.color,
    },
  ], sellerId);

  res.status(201).json(receipt(order));
}

// POST /api/orders/from-cart (customer must be logged in). One order for everything in the cart.
export async function createFromCart(req, res) {
  const customer = await loadCompleteCustomer(req.customer.id, res);
  if (!customer) return;

  const cartId = req.get('X-Cart-Id');
  if (!cartId || !/^[0-9a-f-]{36}$/i.test(cartId)) {
    return res.status(400).json({ message: 'Your cart could not be found. Please refresh the page.' });
  }

  const cart = await Cart.findOne({ cartId }).lean();
  const lines = cart?.items ?? [];
  if (lines.length === 0) {
    return res.status(400).json({ message: 'Your cart is empty' });
  }

  const products = await Product.find({ _id: { $in: lines.map((l) => l.productId) } }).lean();
  const byId = new Map(products.map((p) => [String(p._id), p]));

  const items = [];
  for (const line of lines) {
    const p = byId.get(String(line.productId));
    if (!p) {
      return res.status(409).json({
        message: 'An item in your cart is no longer available. Please remove it and try again.',
      });
    }
    const variant = resolveVariant(p, { size: line.size, color: line.color });
    if (variant.error) {
      return res.status(409).json({ message: `${p.name}: ${variant.error}` });
    }
    items.push({
      productId: p._id,
      productName: p.name,
      productImage: variant.image,
      quantity: line.quantity,
      priceAtPurchase: p.price,
      size: variant.size,
      color: variant.color,
    });
  }

  const sellerId = await sellerForOrder(req.body?.referralSlug, customer);
  // Apply the promo code the customer chose. A "use only once" code is used up here, once.
  const subtotal = items.reduce((sum, i) => sum + i.priceAtPurchase * i.quantity, 0);
  let promo = null;
  let discount = 0;
  if (cart.promoCode) {
    const result = await findUsablePromo(cart.promoCode);
    if (result.error) {
      return res.status(409).json({ message: `${result.error}. Remove it from your cart to continue.` });
    }
    promo = result.promo;
    discount = discountFor(promo, subtotal);
    const now = new Date();
    const claim = promo.singleUse
      ? await PromoCode.updateOne({ _id: promo._id, usedCount: 0 }, { $inc: { usedCount: 1 }, $set: { lastUsedAt: now } })
      : await PromoCode.updateOne({ _id: promo._id, expiresAt: { $gt: now } }, { $inc: { usedCount: 1 }, $set: { lastUsedAt: now } });
    if (claim.modifiedCount !== 1) {
      return res.status(409).json({ message: 'This promo code is no longer valid. Remove it to continue.' });
    }
  }

  let order;
  try {
    order = await placeOrder(customer, items, sellerId, { promoCode: promo?.code ?? '', discountAmount: discount });
  } catch (err) {
    // The order failed, so give the promo code back.
    if (promo) await PromoCode.updateOne({ _id: promo._id }, { $inc: { usedCount: -1 } });
    throw err;
  }
  await Cart.updateOne({ cartId }, { $set: { items: [], promoCode: '' } });

  res.status(201).json(receipt(order));
}

// POST /api/orders/track (public). Body has EITHER orderId OR mobileNumber.
//  - orderId: returns one order with full details.
//  - mobileNumber: returns a list of recent order summaries (no addresses).
export async function track(req, res) {
  const { orderId, mobileNumber } = req.validated;

  if (orderId) {
    const order = await Order.findOne({ orderId }).lean();
    if (!order) {
      return res.status(404).json({ message: 'No order found with this Order ID' });
    }
    return res.json(toCustomerView(order));
  }

  const orders = await Order.find({ mobileNumber }).sort({ createdAt: -1 }).limit(20).lean();
  if (orders.length === 0) {
    return res.status(404).json({ message: 'No orders found for this mobile number' });
  }
  return res.json({ orders: orders.map(toSummary) });
}

// POST /api/orders/:orderId/cancel (public). Needs the mobile number to confirm ownership.
// Only allowed while the order is still "Ordered" and within the 2-hour window.
export async function cancel(req, res) {
  const { orderId } = req.params;
  if (!ORDER_ID_RE.test(orderId)) {
    return res.status(400).json({ message: 'Invalid order ID' });
  }

  const { mobileNumber } = req.validated;
  const now = new Date();
  const cutoff = new Date(now.getTime() - CANCEL_WINDOW_MS);

  // A single conditional update, so a cancel and an admin confirmation cannot both win.
  const result = await Order.updateOne(
    { orderId, mobileNumber, status: 'Ordered', createdAt: { $gt: cutoff } },
    { $set: { status: 'Cancelled', cancelledAt: now, statusUpdatedAt: now } }
  );

  if (result.modifiedCount === 1) {
    return res.json({ message: 'Your order has been cancelled', status: 'Cancelled' });
  }

  const order = await Order.findOne({ orderId, mobileNumber }).lean();
  if (!order) {
    return res.status(404).json({ message: 'No order matches this Order ID and mobile number' });
  }
  if (order.status !== 'Ordered') {
    return res.status(409).json({
      message: `This order is already ${order.status.toLowerCase()} and can no longer be cancelled`,
    });
  }
  return res.status(403).json({ message: CANCEL_EXPIRED_MSG });
}

// POST /api/orders/:orderId/return (public). Needs the mobile number to confirm ownership.
// Allowed only for Delivered orders, within 24 hours of delivery, and only once per order.
export async function requestReturn(req, res) {
  const { orderId } = req.params;
  if (!ORDER_ID_RE.test(orderId)) {
    return res.status(400).json({ message: 'Invalid order ID' });
  }

  const { mobileNumber, reason } = req.validated;
  const now = new Date();
  const cutoff = new Date(now.getTime() - RETURN_WINDOW_MS);

  // A single conditional update, so two simultaneous requests cannot both succeed.
  const result = await Order.updateOne(
    {
      orderId,
      mobileNumber,
      status: 'Delivered',
      deliveredAt: { $gt: cutoff },
      returnRequest: null,
    },
    {
      $set: {
        returnRequest: { status: 'Requested', reason: reason ?? '', requestedAt: now, updatedAt: now },
      },
    }
  );

  if (result.modifiedCount === 1) {
    return res.status(201).json({ message: 'Your return request has been submitted', status: 'Requested' });
  }

  const order = await Order.findOne({ orderId, mobileNumber }).lean();
  if (!order) {
    return res.status(404).json({ message: 'No order matches this Order ID and mobile number' });
  }
  if (order.returnRequest) {
    return res.status(409).json({ message: 'A return has already been requested for this order' });
  }
  if (order.status !== 'Delivered') {
    return res.status(409).json({ message: 'Only delivered orders can be returned' });
  }
  return res.status(403).json({ message: 'The 24-hour return window has closed for this order' });
}

// GET /api/admin/orders?status=&search=
export async function listAdmin(req, res) {
  const { status, search } = req.validated;

  const filter = {};
  if (status) filter.status = status;
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ orderId: rx }, { mobileNumber: rx }];
  }

  const orders = await Order.find(filter)
    .populate('sellerId', 'name slug')
    .sort({ createdAt: -1 })
    .limit(500)
    .lean();
  res.json(orders);
}

// PATCH /api/admin/orders/:id/status  body: { status }
// Cancelled and Delivered orders are final. Delivered orders cannot be cancelled.
export async function updateStatus(req, res) {
  const order = await Order.findById(req.params.id);
  if (!order) {
    return res.status(404).json({ message: 'Order not found' });
  }
  if (order.status === 'Cancelled') {
    return res.status(409).json({ message: 'Cancelled orders cannot be changed' });
  }

  const { status } = req.validated;
  if (status === 'Cancelled' && order.status === 'Delivered') {
    return res.status(409).json({ message: 'Delivered orders cannot be cancelled' });
  }

  const now = new Date();
  order.status = status;
  order.statusUpdatedAt = now;
  // Any move past Ordered counts as confirmation, so record the time once.
  if (!order.confirmedAt) {
    order.confirmedAt = now;
  }
  if (status === 'Cancelled') {
    order.cancelledAt = now;
  }
  if (status === 'Delivered' && !order.deliveredAt) {
    order.deliveredAt = now; // starts the 24-hour return window
  }

  await order.save();
  // Include the seller name, so the admin list still shows it after the change.
  await order.populate('sellerId', 'name slug');
  res.json(order);
}

// GET /api/admin/stats
// totalOrders counts only orders not yet confirmed (still "Ordered").
export async function stats(req, res) {
  const [totalProducts, rows, returnRows] = await Promise.all([
    Product.countDocuments(),
    Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Order.aggregate([
      { $match: { 'returnRequest.status': { $exists: true } } },
      { $group: { _id: '$returnRequest.status', count: { $sum: 1 } } },
    ]),
  ]);

  const byStatus = Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0]));
  rows.forEach((row) => {
    byStatus[row._id] = row.count;
  });

  const returns = { Requested: 0, Approved: 0, Rejected: 0, Returned: 0 };
  returnRows.forEach((row) => {
    returns[row._id] = row.count;
  });

  const allOrders = Object.values(byStatus).reduce((sum, n) => sum + n, 0);

  res.json({
    totalProducts,
    totalOrders: byStatus.Ordered,
    allOrders,
    byStatus,
    returns,
  });
}

// GET /api/admin/returns?status=
export async function listReturns(req, res) {
  const { status } = req.validated;

  const filter = { returnRequest: { $ne: null } };
  if (status) filter['returnRequest.status'] = status;

  const orders = await Order.find(filter).sort({ 'returnRequest.requestedAt': -1 }).limit(500).lean();
  res.json(orders);
}

// Allowed moves for a return request.
const RETURN_TRANSITIONS = {
  Requested: ['Approved', 'Rejected'],
  Approved: ['Returned'],
};

// PATCH /api/admin/returns/:id/status  body: { status }
export async function updateReturn(req, res) {
  const order = await Order.findById(req.params.id);
  if (!order || !order.returnRequest) {
    return res.status(404).json({ message: 'Return request not found' });
  }

  const { status } = req.validated;
  const current = order.returnRequest.status;
  if (!(RETURN_TRANSITIONS[current] ?? []).includes(status)) {
    return res.status(409).json({
      message: `A ${current.toLowerCase()} return cannot be changed to ${status.toLowerCase()}`,
    });
  }

  order.returnRequest.status = status;
  order.returnRequest.updatedAt = new Date();
  await order.save();
  res.json(order);
}

// DELETE /api/admin/orders/:id  (only Cancelled or Delivered orders, removed permanently)
export async function removeOrder(req, res) {
  const order = await Order.findById(req.params.id);
  if (!order) {
    return res.status(404).json({ message: 'Order not found' });
  }
  if (!['Cancelled', 'Delivered'].includes(order.status)) {
    return res.status(409).json({ message: 'Only cancelled or delivered orders can be deleted' });
  }
  await order.deleteOne();
  res.status(204).end();
}

// DELETE /api/admin/orders?status=Cancelled|Delivered  (bulk, permanent)
export async function removeByStatus(req, res) {
  const { status } = req.validated;
  const result = await Order.deleteMany({ status });
  res.json({ deleted: result.deletedCount });
}
