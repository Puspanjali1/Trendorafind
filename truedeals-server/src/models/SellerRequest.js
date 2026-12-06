import mongoose from 'mongoose';

// Requests from people who want to become sellers. The admin accepts (creates the seller) or cancels.
// The password is stored as a hash, so the admin never sees it.
const sellerRequestSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, lowercase: true, trim: true, maxlength: 120 },
    passwordHash: { type: String, required: true },
    message: { type: String, default: '', trim: true, maxlength: 1000 },
    status: { type: String, enum: ['New', 'Accepted', 'Cancelled', 'Done'], default: 'New', index: true },
  },
  { timestamps: true }
);

const SellerRequest = mongoose.model('SellerRequest', sellerRequestSchema);
export default SellerRequest;
