import { Router } from 'express';
import mongoose from 'mongoose';
import { requireAdmin } from './middleware/auth.js';
import { loginLimiter, sensitiveLimiter } from './middleware/rateLimit.js';
import { uploadImage } from './middleware/upload.js';
import { validate, schemas } from './utils/validators.js';
import * as auth from './controllers/authController.js';
import * as products from './controllers/productController.js';
import * as orders from './controllers/orderController.js';
import * as help from './controllers/helpController.js';
import * as banners from './controllers/bannerController.js';

const router = Router();

// Reject malformed IDs in any route that uses :id before they reach MongoDB.
router.param('id', (req, res, next, id) => {
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ message: 'Invalid ID' });
  }
  next();
});

// ---------- Public (customers) ----------
router.get('/products', products.listPublic);
router.get('/banners', banners.listPublic);

router.post('/orders', sensitiveLimiter, validate(schemas.orderCreate), orders.create);
router.post('/orders/track', sensitiveLimiter, validate(schemas.orderTrack), orders.track);
router.post(
  '/orders/:orderId/cancel',
  sensitiveLimiter,
  validate(schemas.orderCancel),
  orders.cancel
);

router.post('/help', sensitiveLimiter, validate(schemas.helpCreate), help.create);

// ---------- Admin authentication ----------
router.post('/admin/login', loginLimiter, validate(schemas.login), auth.login);
router.post('/admin/logout', auth.logout);
router.get('/admin/me', requireAdmin, auth.me);
router.patch(
  '/admin/account',
  requireAdmin,
  loginLimiter,
  validate(schemas.accountUpdate),
  auth.updateAccount
);

// ---------- Admin (all routes require a valid admin session) ----------
router.get('/admin/stats', requireAdmin, orders.stats);

router.get('/admin/banners', requireAdmin, banners.listAdmin);
router.post('/admin/banners', requireAdmin, uploadImage, banners.create);
router.delete('/admin/banners/:id', requireAdmin, banners.remove);

router.get('/admin/products', requireAdmin, products.listAdmin);
router.post(
  '/admin/products',
  requireAdmin,
  uploadImage,
  validate(schemas.productCreate),
  products.create
);
router.patch(
  '/admin/products/:id',
  requireAdmin,
  uploadImage,
  validate(schemas.productUpdate),
  products.update
);
router.patch(
  '/admin/products/:id/pin',
  requireAdmin,
  validate(schemas.pin),
  products.setPin
);
router.delete('/admin/products/:id', requireAdmin, products.remove);

router.get(
  '/admin/orders',
  requireAdmin,
  validate(schemas.orderFilter, 'query'),
  orders.listAdmin
);
router.patch(
  '/admin/orders/:id/status',
  requireAdmin,
  validate(schemas.orderStatusUpdate),
  orders.updateStatus
);

router.get('/admin/help', requireAdmin, help.listAdmin);
router.patch('/admin/help/:id/resolve', requireAdmin, help.resolve);
router.delete('/admin/help/:id', requireAdmin, help.remove);

export default router;
