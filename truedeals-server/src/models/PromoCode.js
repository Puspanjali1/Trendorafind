import mongoose from 'mongoose';

// A promo code. Timed codes expire at expiresAt. "Use only once" codes expire after their first use.
const promoCodeSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true, maxlength: 20 },
    discountAmount: { type: Number, required: true, min: 1 },
    validity: { type: String, required: true },
    singleUse: { type: Boolean, default: false },
    expiresAt: { type: Date, default: null, index: true },
    usedCount: { type: Number, default: 0, min: 0 },
    lastUsedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

const PromoCode = mongoose.model('PromoCode', promoCodeSchema);
export default PromoCode;
