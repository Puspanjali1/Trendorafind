import Customer from '../models/Customer.js';
import Ticket from '../models/Ticket.js';
import { toProfile } from './customerAuthController.js';

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// GET /api/admin/customers?search=
export async function list(req, res) {
  const search = String(req.query.search ?? '').trim().slice(0, 50);
  const filter = {};
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: rx }, { email: rx }, { mobileNumber: rx }];
  }
  const customers = await Customer.find(filter)
    .populate('referredBy', 'name slug')
    .sort({ createdAt: -1 })
    .limit(500)
    .lean();
  res.json(customers.map((c) => ({ ...toProfile(c), createdAt: c.createdAt, referredBy: c.referredBy ?? null })));
}

// PATCH /api/admin/customers/:id
export async function update(req, res) {
  const customer = await Customer.findById(req.params.id);
  if (!customer) {
    return res.status(404).json({ message: 'Customer not found' });
  }

  const data = req.validated;
  if (data.email !== undefined && data.email !== customer.email) {
    if (await Customer.exists({ email: data.email, _id: { $ne: customer._id } })) {
      return res.status(409).json({ message: 'Another account already uses this email' });
    }
  }

  for (const key of ['name', 'email', 'mobileNumber', 'address', 'pincode']) {
    if (data[key] !== undefined) customer[key] = data[key];
  }
  await customer.save();
  res.json(toProfile(customer));
}

// DELETE /api/admin/customers/:id
// Removes the account and its help tickets. Past orders stay, with the details saved on them.
export async function remove(req, res) {
  const customer = await Customer.findByIdAndDelete(req.params.id);
  if (!customer) {
    return res.status(404).json({ message: 'Customer not found' });
  }
  await Ticket.deleteMany({ customerId: customer._id });
  res.status(204).end();
}
