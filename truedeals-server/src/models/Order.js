import mongoose from 'mongoose';
import { ORDER_STATUSES } from '../utils/constants.js';

// Product name, image, and price are copied into the order at purchase time,
// so older orders stay correct when a product is edited or deleted.
const orderSchema = new mongoose.Schema(
  {
    orderId: { type: String, required: true, unique: true, index: true },
    customerName: { type: String, required: true, trim: true },
    mobileNumber: { type: String, required: true, index: true },
    address: { type: String, required: true, trim: true },

    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', default: null },
    productName: { type: String, required: true },
    productImage: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1, max: 10 },
    priceAtPurchase: { type: Number, required: true, min: 0 },
    totalPrice: { type: Number, required: true, min: 0 },

    status: { type: String, enum: ORDER_STATUSES, default: 'Pending', index: true },
    confirmedAt: { type: Date, default: null },
    cancelledAt: { type: Date, default: null },
    statusUpdatedAt: { type: Date, default: null },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

orderSchema.index({ status: 1, createdAt: 1 });

const Order = mongoose.model('Order', orderSchema);
export default Order;
