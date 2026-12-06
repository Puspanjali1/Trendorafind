import SellerTicket from '../models/SellerTicket.js';
import SellerNotification from '../models/SellerNotification.js';

const TWO_DAYS_MS = 2 * 24 * 60 * 60 * 1000;

// ---------- Seller side ----------

// GET /api/seller/tickets
export async function listMine(req, res) {
  const tickets = await SellerTicket.find({ sellerId: req.seller.id }).sort({ updatedAt: -1 }).lean();
  res.json(tickets);
}

// POST /api/seller/tickets  body: { subject, message }
export async function create(req, res) {
  const { subject, message } = req.validated;
  const ticket = await SellerTicket.create({
    sellerId: req.seller.id,
    subject,
    status: 'Open',
    replies: [{ by: 'seller', message, createdAt: new Date() }],
  });
  res.status(201).json(ticket);
}

// POST /api/seller/tickets/:id/reply  body: { message }
export async function sellerReply(req, res) {
  const ticket = await SellerTicket.findOne({ _id: req.params.id, sellerId: req.seller.id });
  if (!ticket) return res.status(404).json({ message: 'Ticket not found' });
  if (ticket.status === 'Closed') {
    return res.status(409).json({ message: 'This ticket is closed. Please raise a new ticket.' });
  }
  ticket.replies.push({ by: 'seller', message: req.validated.message, createdAt: new Date() });
  ticket.status = 'Open';
  await ticket.save();
  res.json(ticket);
}

// GET /api/seller/notifications  (only the last two days, plus how many are unread)
export async function notifications(req, res) {
  const since = new Date(Date.now() - TWO_DAYS_MS);
  const list = await SellerNotification.find({ sellerId: req.seller.id, createdAt: { $gte: since } })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();
  res.json({ unread: list.filter((n) => !n.readAt).length, items: list });
}

// POST /api/seller/notifications/read  (called when the seller opens the list)
export async function markNotificationsRead(req, res) {
  await SellerNotification.updateMany({ sellerId: req.seller.id, readAt: null }, { $set: { readAt: new Date() } });
  res.status(204).end();
}

// ---------- Admin side ----------

// GET /api/admin/seller-tickets?status=
export async function listAll(req, res) {
  const { status } = req.validated;
  const filter = status ? { status } : {};
  const tickets = await SellerTicket.find(filter)
    .populate('sellerId', 'name email slug avatarUrl')
    .sort({ updatedAt: -1 })
    .limit(300)
    .lean();
  res.json(tickets);
}

// POST /api/admin/seller-tickets/:id/reply  body: { message }
// Creates a notification, so the seller sees a blue dot until they read it.
export async function adminReply(req, res) {
  const ticket = await SellerTicket.findById(req.params.id);
  if (!ticket) return res.status(404).json({ message: 'Ticket not found' });
  if (ticket.status === 'Closed') {
    return res.status(409).json({ message: 'This ticket is closed. Reopen it before replying.' });
  }

  ticket.replies.push({ by: 'admin', message: req.validated.message, createdAt: new Date() });
  ticket.status = 'Answered';
  await ticket.save();

  await SellerNotification.create({
    sellerId: ticket.sellerId,
    ticketId: ticket._id,
    message: `Trendorafind replied to your ticket: ${ticket.subject}`.slice(0, 200),
    expireAt: new Date(Date.now() + TWO_DAYS_MS),
  });

  res.json(ticket);
}

// DELETE /api/admin/seller-tickets/:id  (permanent, with its notifications)
export async function adminDelete(req, res) {
  const ticket = await SellerTicket.findByIdAndDelete(req.params.id);
  if (!ticket) return res.status(404).json({ message: 'Ticket not found' });
  await SellerNotification.deleteMany({ ticketId: ticket._id });
  res.status(204).end();
}

// PATCH /api/admin/seller-tickets/:id/status  body: { status }
export async function adminSetStatus(req, res) {
  const ticket = await SellerTicket.findById(req.params.id);
  if (!ticket) return res.status(404).json({ message: 'Ticket not found' });
  ticket.status = req.validated.status;
  await ticket.save();
  res.json(ticket);
}
