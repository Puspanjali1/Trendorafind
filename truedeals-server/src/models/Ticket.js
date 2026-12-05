import mongoose from 'mongoose';
import { TICKET_STATUSES } from '../utils/constants.js';

// A help ticket raised by a logged-in customer. Admin replies appear in the same thread.
const replySchema = new mongoose.Schema(
  {
    by: { type: String, enum: ['customer', 'admin'], required: true },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const ticketSchema = new mongoose.Schema(
  {
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true, index: true },
    subject: { type: String, required: true, trim: true, maxlength: 120 },
    status: { type: String, enum: TICKET_STATUSES, default: 'Open', index: true },
    replies: { type: [replySchema], default: [] },
  },
  { timestamps: true }
);

ticketSchema.index({ updatedAt: -1 });

const Ticket = mongoose.model('Ticket', ticketSchema);
export default Ticket;
