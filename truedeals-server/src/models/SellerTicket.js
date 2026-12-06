import mongoose from 'mongoose';
import { TICKET_STATUSES } from '../utils/constants.js';

// Help tickets raised by sellers from their portal. Admin replies appear in the same thread.
const replySchema = new mongoose.Schema(
  {
    by: { type: String, enum: ['seller', 'admin'], required: true },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const sellerTicketSchema = new mongoose.Schema(
  {
    sellerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Seller', required: true, index: true },
    subject: { type: String, required: true, trim: true, maxlength: 120 },
    status: { type: String, enum: TICKET_STATUSES, default: 'Open', index: true },
    replies: { type: [replySchema], default: [] },
  },
  { timestamps: true }
);

const SellerTicket = mongoose.model('SellerTicket', sellerTicketSchema);
export default SellerTicket;
