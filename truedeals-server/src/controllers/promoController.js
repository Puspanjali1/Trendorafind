import PromoCode from '../models/PromoCode.js';
import { expiryFor, promoStatus } from '../utils/promo.js';

// Shape sent to the admin: the status is worked out now, so it's always current.
function toAdminView(p) {
  return {
    _id: p._id,
    code: p.code,
    discountAmount: p.discountAmount,
    validity: p.validity,
    singleUse: p.singleUse,
    expiresAt: p.expiresAt,
    usedCount: p.usedCount,
    lastUsedAt: p.lastUsedAt,
    createdAt: p.createdAt,
    status: promoStatus(p),
  };
}

// GET /api/admin/promo-codes
export async function list(req, res) {
  const codes = await PromoCode.find().sort({ createdAt: -1 }).lean();
  res.json(codes.map(toAdminView));
}

// POST /api/admin/promo-codes  body: { code, discount, validity }
export async function create(req, res) {
  const { code, discount, validity } = req.validated;
  if (await PromoCode.exists({ code })) {
    return res.status(409).json({ message: 'This promo code already exists' });
  }
  const promo = await PromoCode.create({
    code,
    discountAmount: discount,
    validity,
    singleUse: validity === 'once',
    expiresAt: expiryFor(validity),
    usedCount: 0,
  });
  res.status(201).json(toAdminView(promo));
}

// PATCH /api/admin/promo-codes/:id  body: any of { code, discount, validity }
// Saving restarts the validity period from now, and a "use only once" code becomes usable again.
export async function update(req, res) {
  const promo = await PromoCode.findById(req.params.id);
  if (!promo) return res.status(404).json({ message: 'Promo code not found' });

  const data = req.validated;
  if (data.code !== undefined && data.code !== promo.code) {
    if (await PromoCode.exists({ code: data.code, _id: { $ne: promo._id } })) {
      return res.status(409).json({ message: 'Another promo code already uses this name' });
    }
    promo.code = data.code;
  }
  if (data.discount !== undefined) promo.discountAmount = data.discount;

  const validity = data.validity ?? promo.validity;
  promo.validity = validity;
  promo.singleUse = validity === 'once';
  promo.expiresAt = expiryFor(validity);
  promo.usedCount = 0;

  await promo.save();
  res.json(toAdminView(promo));
}

// DELETE /api/admin/promo-codes/:id  (removed from the database permanently)
export async function remove(req, res) {
  const promo = await PromoCode.findByIdAndDelete(req.params.id);
  if (!promo) return res.status(404).json({ message: 'Promo code not found' });
  res.status(204).end();
}
