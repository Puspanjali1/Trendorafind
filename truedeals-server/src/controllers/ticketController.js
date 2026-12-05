import Ticket from '../models/Ticket.js';

// GET /api/admin/tickets?status=
export async function listAll(req, res) {
  const { status } = req.validated;
  const filter = status ? { status } : {};

  const tickets = await Ticket.find(filter)
    .populate('customerId', 'name email mobileNumber')
    .sort({ updatedAt: -1 })
    .limit(300)
    .lean();
  res.json(tickets);
}

// POST /api/admin/tickets/:id/reply  body: { message }
export async function reply(req, res) {
  const ticket = await Ticket.findById(req.params.id);
  if (!ticket) {
    return res.status(404).json({ message: 'Ticket not found' });
  }
  if (ticket.status === 'Closed') {
    return res.status(409).json({ message: 'This ticket is closed. Reopen it before replying.' });
  }

  ticket.replies.push({ by: 'admin', message: req.validated.message, createdAt: new Date() });
  ticket.status = 'Answered';
  await ticket.save();
  res.json(ticket);
}

// PATCH /api/admin/tickets/:id/status  body: { status }
export async function setStatus(req, res) {
  const ticket = await Ticket.findById(req.params.id);
  if (!ticket) {
    return res.status(404).json({ message: 'Ticket not found' });
  }
  ticket.status = req.validated.status;
  await ticket.save();
  res.json(ticket);
}
