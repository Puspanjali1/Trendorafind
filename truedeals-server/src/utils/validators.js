import { z } from 'zod';
import {
  ORDER_STATUSES,
  ADMIN_SETTABLE_STATUSES,
  ORDER_ID_RE,
  CATEGORIES,
  RETURN_STATUSES,
  SIZES,
} from './constants.js';

// Indian 10-digit mobile numbers. Change this regex if you serve other countries.
const mobileNumber = z
  .string()
  .trim()
  .regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number');

const objectId = z.string().regex(/^[a-fA-F0-9]{24}$/, 'Invalid product ID');
const orderId = z.string().trim().regex(ORDER_ID_RE, 'Invalid order ID');
const pincode = z.string().trim().regex(/^\d{6}$/, 'Enter a valid 6-digit pincode');
const variantText = z.string().trim().max(30).optional();

// Multipart forms send arrays as JSON text, for example '["M","L"]'.
const fromJson = (schema) =>
  z.preprocess((v) => {
    if (v === undefined || v === null || v === '') return [];
    if (typeof v === 'string') {
      try {
        return JSON.parse(v);
      } catch {
        return v;
      }
    }
    return v;
  }, schema);

// Empty string means "no original price", stored as null. Omitting the field leaves it unchanged.
const optionalPrice = z.preprocess(
  (v) => (v === '' ? null : v),
  z.coerce.number().min(0, 'Price cannot be negative').nullable().optional()
);

const productFields = z.object({
  name: z.string().trim().min(2, 'Name is too short').max(150),
  description: z.string().trim().min(5, 'Description is too short').max(2000),
  price: z.coerce.number().min(0, 'Price cannot be negative'),
  originalPrice: optionalPrice,
  category: z.enum(CATEGORIES, { errorMap: () => ({ message: 'Choose a valid category' }) }).optional(),
  sizes: fromJson(z.array(z.enum(SIZES)).max(SIZES.length)).optional(),
  colors: fromJson(
    z
      .array(
        z.object({
          name: z.string().trim().min(1, 'Give each color a name').max(30),
          hex: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Invalid color'),
        })
      )
      .max(20)
  ).optional(),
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
    pincode,
    productId: objectId,
    quantity: z.coerce.number().int().min(1, 'Minimum quantity is 1').max(10, 'Maximum quantity is 10'),
    size: variantText,
    color: variantText,
  }),

  orderFromCart: z.object({
    customerName: z.string().trim().min(2, 'Enter your name').max(80),
    mobileNumber,
    address: z.string().trim().min(10, 'Enter a full delivery address').max(500),
    pincode,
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

  orderReturn: z.object({
    mobileNumber,
    reason: z.string().trim().max(500, 'Reason is too long').optional(),
  }),

  orderFilter: z.object({
    status: z.enum(ORDER_STATUSES).optional(),
    search: z.string().trim().max(50).optional(),
  }),

  orderStatusUpdate: z.object({
    status: z.enum(ADMIN_SETTABLE_STATUSES, {
      errorMap: () => ({ message: 'Choose Confirmed, Shipped, Out for Delivery, Delivered, or Cancelled' }),
    }),
  }),

  returnFilter: z.object({
    status: z.enum(RETURN_STATUSES).optional(),
  }),

  // Admin moves a return forward. Approved and Rejected are chosen on a Requested return.
  returnUpdate: z.object({
    status: z.enum(['Approved', 'Rejected', 'Returned'], {
      errorMap: () => ({ message: 'Choose Approved, Rejected, or Returned' }),
    }),
  }),

  helpCreate: z.object({
    customerName: z.string().trim().min(2, 'Enter your name').max(80),
    mobileNumber,
    message: z.string().trim().min(5, 'Please write a little more').max(1000),
  }),

  cartAdd: z.object({
    productId: objectId,
    quantity: z.coerce.number().int().min(1, 'Minimum quantity is 1').max(10, 'Maximum quantity is 10').default(1),
    size: variantText,
    color: variantText,
  }),

  cartSet: z.object({
    quantity: z.coerce.number().int().min(0).max(10),
  }),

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

  productCreate: productFields,
  productUpdate: productFields.partial(),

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
