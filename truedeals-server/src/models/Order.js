import mongoose from 'mongoose';
import { ORDER_STATUSES, RETURN_STATUSES } from '../utils/constants.js';

// Nested return request. Missing (undefined) until the customer asks for a return.
const returnRequestSchema = new mongoose.Schema(
  {
    status: { type: String, enum: RETURN_STATUSES, required: true },
    reason: { type: String, trim: true, maxlength: 500, default: '' },
    requestedAt: { type: Date, required: true },
    updatedAt: { type: Date, default: null },
  },
  { _id: false }
);

// One product line in an order. An order can hold several lines (cart checkout).
const itemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', default: null },
    productName: { type: String, required: true },
    productImage: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1, max: 10 },
    priceAtPurchase: { type: Number, required: true, min: 0 },
    size: { type: String, default: '' },
    color: { type: String, default: '' },
  },
  { _id: false }
);

// Product name, image, and price are copied into the order at purchase time,
// so older orders stay correct when a product is edited or deleted.
const orderSchema = new mongoose.Schema(
  {
    orderId: { type: String, required: true, unique: true, index: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', default: null, index: true },
    sellerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Seller', default: null, index: true },
    customerName: { type: String, required: true, trim: true },
    mobileNumber: { type: String, required: true, index: true },
    address: { type: String, required: true, trim: true },
    pincode: { type: String, default: '' },
    promoCode: { type: String, default: '' },
    discountAmount: { type: Number, default: 0, min: 0 },

    items: { type: [itemSchema], default: [] },

    // Summary fields. For multi-item orders they describe the whole order.
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', default: null },
    productName: { type: String, required: true },
    productImage: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    priceAtPurchase: { type: Number, required: true, min: 0 },
    totalPrice: { type: Number, required: true, min: 0 },

    status: { type: String, enum: ORDER_STATUSES, default: 'Ordered', index: true },
    confirmedAt: { type: Date, default: null },
    cancelledAt: { type: Date, default: null },
    statusUpdatedAt: { type: Date, default: null },
    deliveredAt: { type: Date, default: null },
    returnRequest: { type: returnRequestSchema, default: undefined },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

orderSchema.index({ status: 1, createdAt: 1 });

const Order = mongoose.model('Order', orderSchema);
export default Order;
