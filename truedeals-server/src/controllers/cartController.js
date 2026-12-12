import mongoose from 'mongoose';
import Cart from '../models/Cart.js';
import Product from '../models/Product.js';
import { CART_MAX_QTY } from '../utils/constants.js';
import { normalizedColors, resolveVariant } from '../utils/variants.js';
import { discountFor, findUsablePromo } from '../utils/promo.js';

const CART_ID_RE = /^[0-9a-f-]{36}$/i;

// Every cart request must carry a valid X-Cart-Id header.
export function requireCartId(req, res, next) {
  const cartId = req.get('X-Cart-Id');
  if (!cartId || !CART_ID_RE.test(cartId)) {
    return res.status(400).json({ message: 'Missing or invalid cart ID' });
  }
  req.cartId = cartId;
  next();
}

// The photo to show for a cart line: the first photo of its chosen color.
function imageFor(product, colorName) {
  const color = normalizedColors(product).find((c) => c.name === colorName);
  return color?.images[0] ?? product.imageUrl ?? '';
}

// Builds the cart the customer sees. Prices always come from the product table.
async function buildView(cartId) {
  const cart = await Cart.findOne({ cartId }).lean();
  const lines = cart?.items ?? [];
  if (lines.length === 0) return { items: [], count: 0, total: 0, promo: null, discount: 0, payable: 0 };

  const products = await Product.find({ _id: { $in: lines.map((l) => l.productId) } }).lean();
  const byId = new Map(products.map((p) => [String(p._id), p]));

  const items = [];
  const kept = [];
  for (const line of lines) {
    const p = byId.get(String(line.productId));
    if (!p) continue; // the product was deleted, so drop the line
    kept.push(line);
    items.push({
      lineId: String(line._id),
      productId: String(p._id),
      name: p.name,
      imageUrl: imageFor(p, line.color),
      price: p.price,
      originalPrice: p.originalPrice,
      category: p.category,
      sizes: p.sizes ?? [],
      colors: normalizedColors(p),
      size: line.size ?? '',
      color: line.color ?? '',
      quantity: line.quantity,
      lineTotal: p.price * line.quantity,
    });
  }

  if (kept.length !== lines.length) {
    await Cart.updateOne({ cartId }, { $set: { items: kept } });
  }

  const subtotal = items.reduce((sum, i) => sum + i.lineTotal, 0);

  // Re-check the applied promo code on every view, so an expired or used code drops off on its own.
  let promo = null;
  let discount = 0;
  if (cart?.promoCode) {
    const result = await findUsablePromo(cart.promoCode);
    if (result.promo) {
      discount = discountFor(result.promo, subtotal);
      promo = { code: result.promo.code, discountAmount: result.promo.discountAmount };
    } else {
      await Cart.updateOne({ cartId }, { $set: { promoCode: '' } });
    }
  }

  return {
    items,
    count: items.reduce((sum, i) => sum + i.quantity, 0),
    total: subtotal,
    promo,
    discount,
    payable: subtotal - discount,
  };
}

// GET /api/cart
export async function get(req, res) {
  res.json(await buildView(req.cartId));
}

// POST /api/cart/items  body: { productId, quantity, size, color }
// Same product, size, and color adds to the existing line. Otherwise a new line is created.
export async function addItem(req, res) {
  const { productId, quantity, size, color } = req.validated;

  const product = await Product.findById(productId).lean();
  if (!product) {
    return res.status(404).json({ message: 'This product is no longer available' });
  }

  const variant = resolveVariant(product, { size, color });
  if (variant.error) {
    return res.status(400).json({ message: variant.error });
  }

  const cart = await Cart.findOneAndUpdate(
    { cartId: req.cartId },
    { $setOnInsert: { cartId: req.cartId } },
    { upsert: true, new: true }
  );

  const line = cart.items.find(
    (i) => String(i.productId) === productId && i.size === variant.size && i.color === variant.color
  );
  if (line) {
    line.quantity = Math.min(line.quantity + quantity, CART_MAX_QTY);
  } else {
    cart.items.push({
      productId,
      quantity: Math.min(quantity, CART_MAX_QTY),
      size: variant.size,
      color: variant.color,
    });
  }
  await cart.save();

  res.status(201).json(await buildView(req.cartId));
}

// PATCH /api/cart/items/:lineId  body: { quantity }  (0 removes the line)
export async function setQuantity(req, res) {
  const { lineId } = req.params;
  if (!mongoose.isValidObjectId(lineId)) {
    return res.status(400).json({ message: 'Invalid cart item' });
  }

  const { quantity } = req.validated;
  const cart = await Cart.findOne({ cartId: req.cartId });
  if (!cart) return res.json(await buildView(req.cartId));

  if (quantity === 0) {
    cart.items.pull(lineId);
  } else {
    const line = cart.items.id(lineId);
    if (!line) return res.status(404).json({ message: 'That item is no longer in your cart' });
    line.quantity = quantity;
  }

  await cart.save();
  res.json(await buildView(req.cartId));
}

// DELETE /api/cart/items/:lineId
export async function removeItem(req, res) {
  const { lineId } = req.params;
  if (!mongoose.isValidObjectId(lineId)) {
    return res.status(400).json({ message: 'Invalid cart item' });
  }

  await Cart.updateOne(
    { cartId: req.cartId },
    { $pull: { items: { _id: new mongoose.Types.ObjectId(lineId) } } }
  );
  res.json(await buildView(req.cartId));
}

// POST /api/cart/promo  body: { code }
export async function applyPromo(req, res) {
  const result = await findUsablePromo(req.validated.code);
  if (result.error) return res.status(400).json({ message: result.error });
  await Cart.updateOne({ cartId: req.cartId }, { $set: { promoCode: result.promo.code } }, { upsert: true });
  res.json(await buildView(req.cartId));
}

// DELETE /api/cart/promo
export async function removePromo(req, res) {
  await Cart.updateOne({ cartId: req.cartId }, { $set: { promoCode: '' } });
  res.json(await buildView(req.cartId));
}
