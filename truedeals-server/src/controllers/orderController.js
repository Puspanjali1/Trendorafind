import Order from '../models/Order.js';
import Product from '../models/Product.js';
import { generateOrderId } from '../utils/orderId.js';
import { CANCEL_WINDOW_MS, ORDER_ID_RE } from '../utils/constants.js';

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

// Full details for one order. Shown when the customer looks up an Order ID.
function toCustomerView(o) {
  const cancelDeadline = new Date(new Date(o.createdAt).getTime() + CANCEL_WINDOW_MS);
  return {
    orderId: o.orderId,
    customerName: o.customerName,
    address: o.address,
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
    cancelDeadline,
    canCancel: o.status === 'Pending' && Date.now() < cancelDeadline.getTime(),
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

// POST /api/orders (public)
export async function create(req, res) {
  const { customerName, mobileNumber, address, productId, quantity } = req.validated;

  // The price comes from the database, never from the request body.
  const product = await Product.findById(productId).lean();
  if (!product) {
    return res.status(404).json({ message: 'This product is no longer available' });
  }

  const order = await createWithUniqueId({
    customerName,
    mobileNumber,
    address,
    productId: product._id,
    productName: product.name,
    productImage: product.imageUrl,
    quantity,
    priceAtPurchase: product.price,
    totalPrice: product.price * quantity,
    status: 'Pending',
  });

  res.status(201).json({
    orderId: order.orderId,
    status: order.status,
    totalPrice: order.totalPrice,
    createdAt: order.createdAt,
  });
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
export async function cancel(req, res) {
  const { orderId } = req.params;
  if (!ORDER_ID_RE.test(orderId)) {
    return res.status(400).json({ message: 'Invalid order ID' });
  }

  const { mobileNumber } = req.validated;
  const now = new Date();
  const cutoff = new Date(now.getTime() - CANCEL_WINDOW_MS);

  // A single conditional update, so a cancel and the auto-confirm job cannot both win.
  const result = await Order.updateOne(
    { orderId, mobileNumber, status: 'Pending', createdAt: { $gt: cutoff } },
    { $set: { status: 'Cancelled', cancelledAt: now, statusUpdatedAt: now } }
  );

  if (result.modifiedCount === 1) {
    return res.json({ message: 'Your order has been cancelled', status: 'Cancelled' });
  }

  const order = await Order.findOne({ orderId, mobileNumber }).lean();
  if (!order) {
    return res.status(404).json({ message: 'No order matches this Order ID and mobile number' });
  }
  if (order.status !== 'Pending') {
    return res.status(409).json({
      message: `This order is already ${order.status.toLowerCase()} and cannot be cancelled`,
    });
  }
  return res.status(403).json({ message: CANCEL_EXPIRED_MSG });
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

  const orders = await Order.find(filter).sort({ createdAt: -1 }).limit(500).lean();
  res.json(orders);
}

// PATCH /api/admin/orders/:id/status  body: { status }
// Admins can cancel at any time, except after delivery.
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
  if (status === 'Confirmed' && !order.confirmedAt) {
    order.confirmedAt = now;
  }
  if (status === 'Cancelled') {
    order.cancelledAt = now;
  }

  await order.save();
  res.json(order);
}

// GET /api/admin/stats
export async function stats(req, res) {
  const [totalProducts, rows] = await Promise.all([
    Product.countDocuments(),
    Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
  ]);

  const byStatus = { Pending: 0, Confirmed: 0, Dispatched: 0, Delivered: 0, Cancelled: 0 };
  rows.forEach((row) => {
    byStatus[row._id] = row.count;
  });
  const totalOrders = Object.values(byStatus).reduce((sum, n) => sum + n, 0);

  res.json({ totalProducts, totalOrders, byStatus });
}
