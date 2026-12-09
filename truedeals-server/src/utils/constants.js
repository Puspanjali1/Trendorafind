// Order flow: Ordered -> Confirmed -> Shipped -> Out for Delivery -> Delivered (Cancelled can end an order).
// Ordered becomes Confirmed automatically after 2 hours, or when the admin confirms it.
export const ORDER_STATUSES = ['Ordered', 'Confirmed', 'Shipped', 'Out for Delivery', 'Delivered', 'Cancelled'];

// Statuses an admin can choose. "Ordered" is set only when the order is placed.
export const ADMIN_SETTABLE_STATUSES = ['Confirmed', 'Shipped', 'Out for Delivery', 'Delivered', 'Cancelled'];

export const CANCEL_WINDOW_MS = 2 * 60 * 60 * 1000; // customers can cancel within 2 hours

export const ORDER_ID_RE = /^TD-[A-F0-9]{8}$/;

// Product categories. Keep in sync with PRODUCT_CATEGORIES in the client's src/lib/categories.js.
export const CATEGORIES = [
  'Fashion',
  'Mobiles',
  'Electronics',
  'Beauty',
  'Home',
  'Appliances',
  'Toys',
  'Health & Wellness',
  'Auto accessories',
  'Sports',
  'Furniture',
  'Books',
  'General',
];

export const CART_MAX_QTY = 10;

// Customers can request a return only within this window after delivery.
export const RETURN_WINDOW_MS = 24 * 60 * 60 * 1000;

// Return flow: Requested -> Approved -> Returned, or Requested -> Rejected.
export const RETURN_STATUSES = ['Requested', 'Approved', 'Rejected', 'Returned'];

// Sizes offered for products in the Fashion category.
export const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', '4XL', '5XL', '6XL'];

// Shoe and sleeper sizes (Fashion category).
export const SHOE_SIZES = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14', '15', '16'];

export const ALL_SIZES = [...SIZES, ...SHOE_SIZES];

// Each color of a product can have up to this many photos.
export const MAX_COLOR_IMAGES = 7;

export const TICKET_STATUSES = ['Open', 'Answered', 'Closed'];
