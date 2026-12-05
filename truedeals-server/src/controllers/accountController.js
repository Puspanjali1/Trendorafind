import Customer from '../models/Customer.js';
import Order from '../models/Order.js';
import Ticket from '../models/Ticket.js';
import { imagekit } from '../config/imagekit.js';
import { toProfile } from './customerAuthController.js';
import { toCustomerView } from './orderController.js';
import { CANCEL_WINDOW_MS, RETURN_WINDOW_MS, ORDER_ID_RE } from '../utils/constants.js';

const AVATAR_FOLDER = '/truedeals/avatars';

async function findCustomer(req, res) {
  const customer = await Customer.findById(req.customer.id);
  if (!customer) {
    res.status(401).json({ message: 'Please log in to continue', code: 'LOGIN_REQUIRED' });
    return null;
  }
  return customer;
}

// PATCH /api/account/profile  body: any of { name, mobileNumber, address, pincode }
export async function updateProfile(req, res) {
  const customer = await findCustomer(req, res);
  if (!customer) return;

  const data = req.validated;
  if (data.email !== undefined && data.email !== customer.email) {
    if (await Customer.exists({ email: data.email, _id: { $ne: customer._id } })) {
      return res.status(409).json({ message: 'That email is already used by another account' });
    }
    customer.email = data.email;
  }
  if (data.name !== undefined) customer.name = data.name;
  if (data.mobileNumber !== undefined) customer.mobileNumber = data.mobileNumber;
  if (data.address !== undefined) customer.address = data.address;
  if (data.pincode !== undefined) customer.pincode = data.pincode;

  await customer.save();
  res.json(toProfile(customer));
}

// POST /api/account/avatar (multipart: "avatar")
export async function uploadAvatar(req, res) {
  if (!req.file) {
    return res.status(400).json({ message: 'Choose a photo to upload' });
  }
  const customer = await findCustomer(req, res);
  if (!customer) return;

  const upload = await imagekit.upload({
    file: req.file.buffer,
    fileName: `avatar-${customer._id}-${Date.now()}.jpg`,
    folder: AVATAR_FOLDER,
  });

  const oldFileId = customer.avatarFileId;
  customer.avatarUrl = upload.url;
  customer.avatarFileId = upload.fileId;
  await customer.save();

  if (oldFileId) {
    try {
      await imagekit.deleteFile(oldFileId);
    } catch (err) {
      console.error('Old avatar delete failed:', err.message);
    }
  }

  res.json(toProfile(customer));
}

// GET /api/account/orders
export async function listOrders(req, res) {
  const orders = await Order.find({ customerId: req.customer.id })
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  res.json(orders.map(toCustomerView));
}

// POST /api/account/orders/:orderId/cancel
export async function cancelOrder(req, res) {
  const { orderId } = req.params;
  if (!ORDER_ID_RE.test(orderId)) {
    return res.status(400).json({ message: 'Invalid order ID' });
  }

  const now = new Date();
  const cutoff = new Date(now.getTime() - CANCEL_WINDOW_MS);
  const result = await Order.updateOne(
    { orderId, customerId: req.customer.id, status: 'Ordered', createdAt: { $gt: cutoff } },
    { $set: { status: 'Cancelled', cancelledAt: now, statusUpdatedAt: now } }
  );

  if (result.modifiedCount === 1) {
    return res.json({ message: 'Your order has been cancelled', status: 'Cancelled' });
  }

  const order = await Order.findOne({ orderId, customerId: req.customer.id }).lean();
  if (!order) {
    return res.status(404).json({ message: 'Order not found' });
  }
  if (order.status !== 'Ordered') {
    return res.status(409).json({
      message: `This order is already ${order.status.toLowerCase()} and can no longer be cancelled`,
    });
  }
  return res.status(403).json({
    message: 'You cannot cancel this order now. The 2-hour cancellation period has expired.',
  });
}

// POST /api/account/orders/:orderId/return  body: { reason? }
export async function returnOrder(req, res) {
  const { orderId } = req.params;
  if (!ORDER_ID_RE.test(orderId)) {
    return res.status(400).json({ message: 'Invalid order ID' });
  }

  const now = new Date();
  const cutoff = new Date(now.getTime() - RETURN_WINDOW_MS);
  const reason = req.validated.reason ?? '';

  const result = await Order.updateOne(
    {
      orderId,
      customerId: req.customer.id,
      status: 'Delivered',
      deliveredAt: { $gt: cutoff },
      returnRequest: null,
    },
    { $set: { returnRequest: { status: 'Requested', reason, requestedAt: now, updatedAt: now } } }
  );

  if (result.modifiedCount === 1) {
    return res.status(201).json({ message: 'Your return request has been submitted', status: 'Requested' });
  }

  const order = await Order.findOne({ orderId, customerId: req.customer.id }).lean();
  if (!order) {
    return res.status(404).json({ message: 'Order not found' });
  }
  if (order.returnRequest) {
    return res.status(409).json({ message: 'A return has already been requested for this order' });
  }
  if (order.status !== 'Delivered') {
    return res.status(409).json({ message: 'Only delivered orders can be returned' });
  }
  return res.status(403).json({ message: 'The 24-hour return window has closed for this order' });
}

// GET /api/account/tickets
export async function listTickets(req, res) {
  const tickets = await Ticket.find({ customerId: req.customer.id }).sort({ updatedAt: -1 }).lean();
  res.json(tickets);
}

// POST /api/account/tickets  body: { subject, message }
export async function createTicket(req, res) {
  const { subject, message } = req.validated;
  const ticket = await Ticket.create({
    customerId: req.customer.id,
    subject,
    status: 'Open',
    replies: [{ by: 'customer', message, createdAt: new Date() }],
  });
  res.status(201).json(ticket);
}

// POST /api/account/tickets/:id/reply  body: { message }
export async function replyTicket(req, res) {
  const ticket = await Ticket.findOne({ _id: req.params.id, customerId: req.customer.id });
  if (!ticket) {
    return res.status(404).json({ message: 'Ticket not found' });
  }
  if (ticket.status === 'Closed') {
    return res.status(409).json({ message: 'This ticket is closed. Please raise a new ticket.' });
  }

  ticket.replies.push({ by: 'customer', message: req.validated.message, createdAt: new Date() });
  ticket.status = 'Open';
  await ticket.save();
  res.json(ticket);
}
