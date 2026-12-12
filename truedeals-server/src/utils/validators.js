import { z } from 'zod';
import { PROMO_VALIDITY_VALUES } from './promo.js';
import {
  ORDER_STATUSES,
  ADMIN_SETTABLE_STATUSES,
  ORDER_ID_RE,
  CATEGORIES,
  RETURN_STATUSES,
  ALL_SIZES,
  TICKET_STATUSES,
  MAX_COLOR_IMAGES,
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
const address = z.string().trim().min(10, 'Enter a full delivery address').max(500);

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

// A color sent from the admin form. "keep" lists photos that are already uploaded.
const colorInput = z.object({
  name: z.string().trim().min(1, 'Give each color a name').max(30),
  hex: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Invalid color'),
  keep: z
    .array(
      z.object({
        url: z.string().url(),
        fileId: z.string().min(1),
      })
    )
    .max(MAX_COLOR_IMAGES)
    .optional()
    .default([]),
});

const productFields = z.object({
  name: z.string().trim().min(2, 'Name is too short').max(150),
  description: z.string().trim().min(5, 'Description is too short').max(2000),
  price: z.coerce.number().min(0, 'Price cannot be negative'),
  originalPrice: optionalPrice,
  category: z.enum(CATEGORIES, { errorMap: () => ({ message: 'Choose a valid category' }) }).optional(),
  sizes: fromJson(z.array(z.enum(ALL_SIZES)).max(ALL_SIZES.length)).optional(),
  colors: fromJson(z.array(colorInput).max(20)).optional(),
});

export const schemas = {
  login: z.object({
    email: z.string().trim().toLowerCase().email('Enter a valid email'),
    password: z.string().min(1, 'Password is required').max(200),
  }),

  // Customer signup: name, email, number, password, and confirm password.
  customerSignup: z
    .object({
      name: z.string().trim().min(2, 'Enter your name').max(80),
      email: z.string().trim().toLowerCase().email('Enter a valid email'),
      mobileNumber,
      password: z.string().min(8, 'Password must be at least 8 characters').max(200),
      confirmPassword: z.string(),
      referralSlug: z.string().trim().max(10).optional(),
    })
    .refine((d) => d.password === d.confirmPassword, {
      message: 'Passwords do not match',
      path: ['confirmPassword'],
    }),

  customerLogin: z.object({
    email: z.string().trim().toLowerCase().email('Enter a valid email'),
    password: z.string().min(1, 'Password is required').max(200),
  }),

  // Profile fields are all optional, but at least one must be sent.
  profileUpdate: z
    .object({
      name: z.string().trim().min(2, 'Enter your name').max(80).optional(),
      email: z.string().trim().toLowerCase().email('Enter a valid email').optional(),
      mobileNumber: mobileNumber.optional(),
      address: address.optional(),
      pincode: pincode.optional(),
    })
    .refine((d) => Object.values(d).some((v) => v !== undefined), { message: 'Nothing to update' }),

  orderCreate: z.object({
    referralSlug: z.string().trim().max(10).optional(),
    productId: objectId,
    quantity: z.coerce.number().int().min(1, 'Minimum quantity is 1').max(10, 'Maximum quantity is 10'),
    size: variantText,
    color: variantText,
  }),

  // Cart checkout takes no body. Delivery details come from the customer's profile.
  orderFromCart: z.object({ referralSlug: z.string().trim().max(10).optional() }).passthrough(),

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

  accountReturn: z.object({
    reason: z.string().trim().max(500, 'Reason is too long').optional(),
  }),

  ticketCreate: z.object({
    subject: z.string().trim().min(3, 'Add a short subject').max(120),
    message: z.string().trim().min(5, 'Please describe your issue').max(2000),
  }),

  ticketReply: z.object({
    message: z.string().trim().min(1, 'Write a message').max(2000),
  }),

  ticketFilter: z.object({
    status: z.enum(TICKET_STATUSES).optional(),
  }),

  ticketStatus: z.object({
    status: z.enum(TICKET_STATUSES),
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

  // Admin edits a customer's details. At least one field must be sent.
  adminCustomerUpdate: z
    .object({
      name: z.string().trim().min(2, 'Enter a name').max(80).optional(),
      email: z.string().trim().toLowerCase().email('Enter a valid email').optional(),
      mobileNumber: mobileNumber.optional(),
      address: z.string().trim().max(500).optional(),
      pincode: z.string().trim().regex(/^(\d{6})?$/, 'Enter a valid 6-digit pincode').optional(),
    })
    .refine((d) => Object.values(d).some((v) => v !== undefined), { message: 'Nothing to update' }),

  // Permanent cleanup: only finished orders can be deleted in bulk.
  orderBulkDelete: z.object({
    status: z.enum(['Cancelled', 'Delivered'], {
      errorMap: () => ({ message: 'Only Cancelled or Delivered orders can be deleted' }),
    }),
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

  // Admin creates a seller. The admin sets the seller's login password.
  sellerCreate: z.object({
    name: z.string().trim().min(2, 'Enter the seller name').max(80),
    email: z.string().trim().toLowerCase().email('Enter a valid email'),
    password: z.string().min(8, 'Password must be at least 8 characters').max(200),
  }),

  sellerUpdate: z.object({
    name: z.string().trim().min(2, 'Enter the seller name').max(80).optional(),
    email: z.string().trim().toLowerCase().email('Enter a valid email').optional(),
    password: z.string().min(8, 'Password must be at least 8 characters').max(200).optional(),
    removeImage: z.preprocess((v) => v === true || v === 'true', z.boolean()).optional(),
  }),

  sellerLogin: z.object({
    email: z.string().trim().toLowerCase().email('Enter a valid email'),
    password: z.string().min(1, 'Password is required').max(200),
  }),

  // Where admin payments go. Empty values clear a field.
  sellerPayoutUpdate: z.object({
    upiId: z.string().trim().max(100).refine((v) => v === '' || /^[\w.\-]{2,256}@[A-Za-z]{2,64}$/.test(v), 'Enter a valid UPI ID, like name@bank').optional(),
    accountHolderName: z.string().trim().max(80).refine((v) => v === '' || v.length >= 2, 'Enter the account holder name').optional(),
    accountNumber: z.string().trim().max(20).refine((v) => v === '' || /^\d{6,18}$/.test(v), 'Enter a valid account number').optional(),
    ifsc: z.string().trim().toUpperCase().max(11).refine((v) => v === '' || /^[A-Z]{4}0[A-Z0-9]{6}$/.test(v), 'Enter a valid IFSC code').optional(),
  }),

  sellerProfileUpdate: z
    .object({
      name: z.string().trim().min(2, 'Enter your name').max(80).optional(),
      email: z.string().trim().toLowerCase().email('Enter a valid email').optional(),
    })
    .refine((d) => Object.values(d).some((v) => v !== undefined), { message: 'Nothing to update' }),

  sellerRequestCreate: z
    .object({
      name: z.string().trim().min(2, 'Enter your name').max(80),
      email: z.string().trim().toLowerCase().email('Enter a valid email'),
      password: z.string().min(8, 'Password must be at least 8 characters').max(200),
      confirmPassword: z.string(),
    })
    .refine((d) => d.password === d.confirmPassword, {
      message: 'Passwords do not match',
      path: ['confirmPassword'],
    }),

  marqueeUpdate: z.object({
    text: z.string().trim().max(200, 'Keep the marquee under 200 characters'),
    color: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Invalid color'),
    enabled: z.preprocess((v) => v === true || v === 'true', z.boolean()),
  }),

  promoCreate: z.object({
    code: z
      .string()
      .trim()
      .toUpperCase()
      .min(3, 'Promo code must be at least 3 characters')
      .max(20, 'Promo code is too long')
      .regex(/^[A-Z0-9_-]+$/, 'Use only letters, numbers, - or _'),
    discount: z.coerce.number().int('Enter a whole rupee amount').min(1, 'Discount must be at least Rs 1').max(100000),
    validity: z.enum(PROMO_VALIDITY_VALUES, { errorMap: () => ({ message: 'Choose how long the code works' }) }),
  }),

  promoUpdate: z.object({
    code: z.string().trim().toUpperCase().min(3).max(20).regex(/^[A-Z0-9_-]+$/, 'Use only letters, numbers, - or _').optional(),
    discount: z.coerce.number().int().min(1).max(100000).optional(),
    validity: z.enum(PROMO_VALIDITY_VALUES).optional(),
  }),

  promoApply: z.object({
    code: z.string().trim().min(1, 'Enter a promo code').max(20),
  }),

  musicUpdate: z.object({
    partyPoppers: z.preprocess((v) => v === true || v === 'true', z.boolean()),
  }),

  popupUpdate: z.object({
    title: z.string().trim().max(120, 'Title is too long').default(''),
    description: z.string().trim().max(500, 'Description is too long').default(''),
    buttonText: z.string().trim().max(40, 'Button text is too long').default(''),
    buttonUrl: z.string().trim().max(300, 'Link is too long').default(''),
    enabled: z.preprocess((v) => v === true || v === 'true', z.boolean()),
    removeImage: z.preprocess((v) => v === true || v === 'true', z.boolean()).optional(),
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
