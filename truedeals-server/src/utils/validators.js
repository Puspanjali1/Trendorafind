import { z } from 'zod';
import { ORDER_STATUSES, ADMIN_SETTABLE_STATUSES, ORDER_ID_RE } from './constants.js';

// Indian 10-digit mobile numbers. Change this regex if you serve other countries.
const mobileNumber = z
  .string()
  .trim()
  .regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number');

const objectId = z.string().regex(/^[a-fA-F0-9]{24}$/, 'Invalid product ID');

const orderId = z.string().trim().regex(ORDER_ID_RE, 'Invalid order ID');

// Multipart form fields arrive as strings, so numbers are coerced.
// An empty string means "no original price", stored as null. Omitting the field leaves it unchanged.
const optionalPrice = z.preprocess(
  (v) => (v === '' ? null : v),
  z.coerce.number().min(0, 'Price cannot be negative').nullable().optional()
);

const productFields = z.object({
  name: z.string().trim().min(2, 'Name is too short').max(150),
  description: z.string().trim().min(5, 'Description is too short').max(2000),
  price: z.coerce.number().min(0, 'Price cannot be negative'),
  originalPrice: optionalPrice,
});

export const schemas = {
  login: z.object({
    email: z.string().trim().toLowerCase().email('Enter a valid email'),
    password: z.string().min(1, 'Password is required').max(200),
  }),

  orderCreate: z.object({
    customerName: z.string().trim().min(2, 'Enter your name').max(80),
    mobileNumber,
    address: z.string().trim().min(10, 'Enter a full delivery address').max(500),
    productId: objectId,
    quantity: z.coerce.number().int().min(1, 'Minimum quantity is 1').max(10, 'Maximum quantity is 10'),
  }),

  // Customer enters EITHER an Order ID OR a mobile number, never both.
  orderTrack: z
    .object({
      orderId: z.string().trim().toUpperCase().regex(ORDER_ID_RE, 'Invalid order ID').optional(),
      mobileNumber: mobileNumber.optional(),
    })
    .refine((d) => Boolean(d.orderId) !== Boolean(d.mobileNumber), {
      message: 'Enter either an Order ID or a mobile number, not both',
    }),

  orderCancel: z.object({
    mobileNumber,
  }),

  orderFilter: z.object({
    status: z.enum(ORDER_STATUSES).optional(),
    search: z.string().trim().max(50).optional(),
  }),

  orderStatusUpdate: z.object({
    status: z.enum(ADMIN_SETTABLE_STATUSES, {
      errorMap: () => ({ message: 'Choose Confirmed, Dispatched, Delivered, or Cancelled' }),
    }),
  }),

  helpCreate: z.object({
    customerName: z.string().trim().min(2, 'Enter your name').max(80),
    mobileNumber,
    message: z.string().trim().min(5, 'Please write a little more').max(1000),
  }),

  productCreate: productFields,
  productUpdate: productFields.partial(),

  // Admin changes their own email and/or password. The current password is always required.
  accountUpdate: z
    .object({
      currentPassword: z.string().min(1, 'Enter your current password').max(200),
      newEmail: z.string().trim().toLowerCase().email('Enter a valid email').optional(),
      newPassword: z.string().min(12, 'New password must be at least 12 characters').max(200).optional(),
    })
    .refine((d) => Boolean(d.newEmail || d.newPassword), {
      message: 'Enter a new email or a new password',
    }),

  pin: z.object({
    isPinned: z.preprocess((v) => v === true || v === 'true', z.boolean()),
  }),
};

// Validates req[source] against a schema and stores the parsed result in req.validated.
export function validate(schema, source = 'body') {
  return (req, res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const first = result.error.issues[0];
      return res.status(400).json({ message: first.message, field: first.path.join('.') });
    }
    req.validated = result.data;
    next();
  };
}
