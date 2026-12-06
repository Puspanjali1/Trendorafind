# Trendorafind Client

React + Vite + Tailwind frontend for the Trendorafind store. It works with the `truedeals-server` backend.

## Setup

1. Start the backend first (see the server README) on port 5000.

2. Install and run the frontend:

   ```bash
   npm install
   npm run dev
   ```

3. Open http://localhost:5173

In development, Vite forwards `/api` requests to `http://localhost:5000`, so cookies work without extra setup.

## Pages

| Route | Who | What |
|---|---|---|
| `/` | Customers | Product grid (pinned first), Order Now, Help |
| `/track` | Customers | Track by Order ID + mobile, view timeline, cancel within 2 hours |
| `/admin/login` | Admin | Email and password login |
| `/admin/dashboard` | Admin | Totals and counts by status |
| `/admin/products` | Admin | Add, edit, delete, pin or unpin, upload images |
| `/admin/orders` | Admin | Search, filter by status, update status, view details |
| `/admin/help` | Admin | View, resolve, or delete customer questions |

## Notes

- **Session handling.** Admin pages check the session on load. If a request returns 401, the user is sent back to the login page.
- **Cancellation.** The Cancel button is enabled only while the server says the order is cancellable and the countdown is still running on the device. The server still enforces the 2-hour rule, so a stale page cannot bypass it.
- **Refreshing a tracked order.** Track details are not saved in the browser. After a page reload, the customer enters the Order ID and mobile number again. This keeps the mobile number out of local storage.
- **Currency.** Amounts are shown in Indian rupees (₹). To change this, edit `src/lib/format.js`.
- **Clearing an original price.** When editing a product, emptying the original price field removes it.

## Production build

```bash
npm run build
```

This creates a `dist/` folder. Host it on any static host, or serve it from the same domain as the API.

If the frontend and API are on different domains:

1. Set `VITE_API_BASE_URL` to the API's public URL (for example, `https://api.truedeals.example`) before building.
2. Make sure the server's `CLIENT_URL` matches the frontend's exact URL, including `https://`.
3. Use HTTPS on both. Admin cookies are `SameSite=None; Secure` in production, and browsers require HTTPS for that.

Single-page routing: configure the host to serve `index.html` for unknown paths, so `/track` and `/admin/*` work when opened directly.
