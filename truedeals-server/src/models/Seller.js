import mongoose from 'mongoose';

// A seller is someone who brings customers to the shop. Each seller has a unique link code,
// e.g. "x23g", which opens the whole shop at trendorafind.shop/x23g.
const sellerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    slug: { type: String, required: true, unique: true, index: true },
    avatarUrl: { type: String, default: '' },
    avatarFileId: { type: String, default: '' },
  },
  { timestamps: true }
);

const Seller = mongoose.model('Seller', sellerSchema);
export default Seller;
