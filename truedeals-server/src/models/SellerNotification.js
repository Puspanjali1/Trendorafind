import mongoose from 'mongoose';

// Tells a seller that the admin replied to their ticket. Each notification is deleted automatically
// two days after it was created, by MongoDB's expiry index (no cron job needed).
const sellerNotificationSchema = new mongoose.Schema(
  {
    sellerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Seller', required: true, index: true },
    ticketId: { type: mongoose.Schema.Types.ObjectId, ref: 'SellerTicket', default: null },
    message: { type: String, required: true, maxlength: 200 },
    readAt: { type: Date, default: null },
    createdAt: { type: Date, default: Date.now },
    expireAt: { type: Date, required: true },
  },
  { versionKey: false }
);

sellerNotificationSchema.index({ expireAt: 1 }, { expireAfterSeconds: 0 });

const SellerNotification = mongoose.model('SellerNotification', sellerNotificationSchema);
export default SellerNotification;
