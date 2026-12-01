export const ORDER_STATUSES = ['Pending', 'Confirmed', 'Dispatched', 'Delivered', 'Cancelled'];

// Statuses an admin may set. Admins can also cancel an order, but not one that is already delivered.
export const ADMIN_SETTABLE_STATUSES = ['Confirmed', 'Dispatched', 'Delivered', 'Cancelled'];

export const CANCEL_WINDOW_MS = 2 * 60 * 60 * 1000; // 2 hours

export const ORDER_ID_RE = /^TD-[A-F0-9]{8}$/;
