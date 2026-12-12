import mongoose from 'mongoose';
import { CART_MAX_QTY } from '../utils/constants.js';

// Carts are anonymous. The browser keeps a random cartId and sends it in the X-Cart-Id header.
// Each line is one product in one size and color. The line's _id is used as its lineId.
const cartSchema = new mongoose.Schema(
  {
    cartId: { type: String, required: true, unique: true },
    // The promo code the customer applied in the cart. Checked again when the order is placed.
    promoCode: { type: String, default: '' },
    items: [
      {
        productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
        quantity: { type: Number, required: true, min: 1, max: CART_MAX_QTY },
        size: { type: String, default: '' },
        color: { type: String, default: '' },
      },
    ],
  },
  { timestamps: true }
);

// Removes carts that have been inactive for 30 days.
cartSchema.index({ updatedAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 30 });

const Cart = mongoose.model('Cart', cartSchema);
export default Cart;
