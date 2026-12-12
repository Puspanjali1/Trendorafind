import { Router } from 'express';
import mongoose from 'mongoose';
import { requireAdmin, requireCustomer, requireSeller } from './middleware/auth.js';
import { loginLimiter, sensitiveLimiter, cartLimiter } from './middleware/rateLimit.js';
import { uploadImage, uploadAvatar, uploadAudio, uploadProductImages, uploadMusic } from './middleware/upload.js';
import { validate, schemas } from './utils/validators.js';
import * as auth from './controllers/authController.js';
import * as customerAuth from './controllers/customerAuthController.js';
import * as account from './controllers/accountController.js';
import * as products from './controllers/productController.js';
import * as orders from './controllers/orderController.js';
import * as help from './controllers/helpController.js';
import * as banners from './controllers/bannerController.js';
import * as cart from './controllers/cartController.js';
import * as voice from './controllers/voiceController.js';
import * as tickets from './controllers/ticketController.js';
import * as adminCustomers from './controllers/adminCustomerController.js';
import * as promo from './controllers/promoController.js';
import * as site from './controllers/siteController.js';
import * as sellers from './controllers/sellerController.js';
import * as sellerPortal from './controllers/sellerPortalController.js';
import * as sellerTickets from './controllers/sellerTicketController.js';

const router = Router();

// Reject malformed IDs in any route that uses :id before they reach MongoDB.
router.param('id', (req, res, next, id) => {
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ message: 'Invalid ID' });
  }
  next();
});

// ---------- Public (anyone) ----------
router.get('/products', products.listPublic);
router.get('/products/:id', products.getOne);
router.get('/products/:id/similar', products.similar);
router.get('/banners', banners.listPublic);
router.get('/site', site.publicSite);
router.get('/sellers/resolve/:slug', sellers.resolve);
router.post('/seller-requests', sensitiveLimiter, validate(schemas.sellerRequestCreate), sellers.requestCreate);

// ---------- Seller portal (sellers only) ----------
router.post('/seller/login', loginLimiter, validate(schemas.sellerLogin), sellerPortal.login);
router.post('/seller/logout', sellerPortal.logout);
router.get('/seller/me', requireSeller, sellerPortal.me);
router.patch(
  '/seller/profile',
  requireSeller,
  sensitiveLimiter,
  validate(schemas.sellerProfileUpdate),
  sellerPortal.updateProfile
);
router.post('/seller/avatar', requireSeller, sensitiveLimiter, uploadImage, sellerPortal.uploadAvatar);
router.get('/seller/orders', requireSeller, sellerPortal.orders);
router.patch('/seller/payout', requireSeller, sensitiveLimiter, validate(schemas.sellerPayoutUpdate), sellerPortal.updatePayout);
router.get('/seller/tickets', requireSeller, sellerTickets.listMine);
router.post('/seller/tickets', requireSeller, sensitiveLimiter, validate(schemas.ticketCreate), sellerTickets.create);
router.post(
  '/seller/tickets/:id/reply',
  requireSeller,
  sensitiveLimiter,
  validate(schemas.ticketReply),
  sellerTickets.sellerReply
);
router.get('/seller/notifications', requireSeller, sellerTickets.notifications);
router.post('/seller/notifications/read', requireSeller, sellerTickets.markNotificationsRead);
router.post('/visits', cartLimiter, site.visitLogger, site.recordVisit);
router.post('/voice/transcribe', sensitiveLimiter, uploadAudio, voice.transcribe);
router.post('/help', sensitiveLimiter, validate(schemas.helpCreate), help.create);

// Public order lookups by Order ID or mobile number (kept for orders placed before accounts).
router.post('/orders/track', sensitiveLimiter, validate(schemas.orderTrack), orders.track);
router.post('/orders/:orderId/cancel', sensitiveLimiter, validate(schemas.orderCancel), orders.cancel);
router.post('/orders/:orderId/return', sensitiveLimiter, validate(schemas.orderReturn), orders.requestReturn);

// ---------- Cart (anonymous, identified by the X-Cart-Id header) ----------
router.get('/cart', cartLimiter, cart.requireCartId, cart.get);
router.post('/cart/items', cartLimiter, cart.requireCartId, validate(schemas.cartAdd), cart.addItem);
router.patch(
  '/cart/items/:lineId',
  cartLimiter,
  cart.requireCartId,
  validate(schemas.cartSet),
  cart.setQuantity
);
router.delete('/cart/items/:lineId', cartLimiter, cart.requireCartId, cart.removeItem);
router.post('/cart/promo', cartLimiter, cart.requireCartId, validate(schemas.promoApply), cart.applyPromo);
router.delete('/cart/promo', cartLimiter, cart.requireCartId, cart.removePromo);

// ---------- Customer accounts ----------
router.post('/auth/signup', loginLimiter, validate(schemas.customerSignup), customerAuth.signup);
router.post('/auth/login', loginLimiter, validate(schemas.customerLogin), customerAuth.login);
router.post('/auth/logout', customerAuth.logout);
router.get('/auth/me', requireCustomer, customerAuth.me);

// Everything below needs a logged-in customer.
router.post(
  '/orders',
  requireCustomer,
  sensitiveLimiter,
  validate(schemas.orderCreate),
  orders.create
);
router.post(
  '/orders/from-cart',
  requireCustomer,
  sensitiveLimiter,
  cart.requireCartId,
  orders.createFromCart
);

router.get('/account/orders', requireCustomer, account.listOrders);
router.post(
  '/account/orders/:orderId/cancel',
  requireCustomer,
  sensitiveLimiter,
  account.cancelOrder
);
router.post(
  '/account/orders/:orderId/return',
  requireCustomer,
  sensitiveLimiter,
  validate(schemas.accountReturn),
  account.returnOrder
);

router.patch(
  '/account/profile',
  requireCustomer,
  sensitiveLimiter,
  validate(schemas.profileUpdate),
  account.updateProfile
);
router.post('/account/avatar', requireCustomer, sensitiveLimiter, uploadAvatar, account.uploadAvatar);

router.get('/account/tickets', requireCustomer, account.listTickets);
router.post(
  '/account/tickets',
  requireCustomer,
  sensitiveLimiter,
  validate(schemas.ticketCreate),
  account.createTicket
);
router.post(
  '/account/tickets/:id/reply',
  requireCustomer,
  sensitiveLimiter,
  validate(schemas.ticketReply),
  account.replyTicket
);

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
  uploadProductImages,
  validate(schemas.productCreate),
  products.create
);
router.patch(
  '/admin/products/:id',
  requireAdmin,
  uploadProductImages,
  validate(schemas.productUpdate),
  products.update
);
router.patch('/admin/products/:id/pin', requireAdmin, validate(schemas.pin), products.setPin);
router.delete('/admin/products/:id', requireAdmin, products.remove);

router.get('/admin/orders', requireAdmin, validate(schemas.orderFilter, 'query'), orders.listAdmin);
router.patch(
  '/admin/orders/:id/status',
  requireAdmin,
  validate(schemas.orderStatusUpdate),
  orders.updateStatus
);

router.get('/admin/returns', requireAdmin, validate(schemas.returnFilter, 'query'), orders.listReturns);
router.patch(
  '/admin/returns/:id/status',
  requireAdmin,
  validate(schemas.returnUpdate),
  orders.updateReturn
);

router.get('/admin/tickets', requireAdmin, validate(schemas.ticketFilter, 'query'), tickets.listAll);
router.post(
  '/admin/tickets/:id/reply',
  requireAdmin,
  validate(schemas.ticketReply),
  tickets.reply
);
router.patch(
  '/admin/tickets/:id/status',
  requireAdmin,
  validate(schemas.ticketStatus),
  tickets.setStatus
);

router.get('/admin/promo-codes', requireAdmin, promo.list);
router.post('/admin/promo-codes', requireAdmin, validate(schemas.promoCreate), promo.create);
router.patch('/admin/promo-codes/:id', requireAdmin, validate(schemas.promoUpdate), promo.update);
router.delete('/admin/promo-codes/:id', requireAdmin, promo.remove);

router.get('/admin/customers', requireAdmin, adminCustomers.list);
router.patch(
  '/admin/customers/:id',
  requireAdmin,
  validate(schemas.adminCustomerUpdate),
  adminCustomers.update
);
router.delete('/admin/customers/:id', requireAdmin, adminCustomers.remove);

router.delete('/admin/orders', requireAdmin, validate(schemas.orderBulkDelete, 'query'), orders.removeByStatus);
router.delete('/admin/orders/:id', requireAdmin, orders.removeOrder);

router.get('/admin/site', requireAdmin, site.adminSite);
router.get('/admin/visits', requireAdmin, site.todayVisits);
router.patch('/admin/marquee', requireAdmin, validate(schemas.marqueeUpdate), site.updateMarquee);
router.put('/admin/popup', requireAdmin, uploadImage, validate(schemas.popupUpdate), site.updatePopup);
router.put('/admin/music', requireAdmin, uploadMusic, validate(schemas.musicUpdate), site.updateMusic);
router.delete('/admin/music', requireAdmin, site.deleteMusic);

// ---------- Admin: sellers (only the admin creates sellers) ----------
router.get('/admin/sellers', requireAdmin, sellers.listAdmin);
router.post('/admin/sellers', requireAdmin, uploadImage, validate(schemas.sellerCreate), sellers.create);
router.patch('/admin/sellers/:id', requireAdmin, uploadImage, validate(schemas.sellerUpdate), sellers.update);
router.delete('/admin/sellers/:id', requireAdmin, sellers.remove);
router.get('/admin/seller-requests', requireAdmin, sellers.listRequests);
router.patch('/admin/seller-requests/:id/accept', requireAdmin, sellers.acceptRequest);
router.patch('/admin/seller-requests/:id/cancel', requireAdmin, sellers.cancelRequest);
router.get('/admin/seller-tickets', requireAdmin, validate(schemas.ticketFilter, 'query'), sellerTickets.listAll);
router.post(
  '/admin/seller-tickets/:id/reply',
  requireAdmin,
  validate(schemas.ticketReply),
  sellerTickets.adminReply
);
router.delete('/admin/seller-tickets/:id', requireAdmin, sellerTickets.adminDelete);
router.patch(
  '/admin/seller-tickets/:id/status',
  requireAdmin,
  validate(schemas.ticketStatus),
  sellerTickets.adminSetStatus
);
router.delete('/admin/seller-requests/:id', requireAdmin, sellers.deleteRequest);

router.get('/admin/help', requireAdmin, help.listAdmin);
router.patch('/admin/help/:id/resolve', requireAdmin, help.resolve);
router.delete('/admin/help/:id', requireAdmin, help.remove);

export default router;
