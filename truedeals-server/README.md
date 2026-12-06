# Trendorafind API

Express and MongoDB backend for the Trendorafind e-commerce site. This folder is the `/server` part of the project. The React frontend (`/client`) is built separately.

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create your environment file:

   ```bash
   cp .env.example .env
   ```

   Fill in `MONGODB_URI`, the ImageKit keys, `JWT_SECRET` (a long random string), `ADMIN_EMAIL`, and `ADMIN_PASSWORD` (at least 12 characters).

3. Create the admin account (run once):

   ```bash
   npm run seed:admin
   ```

   Delete `ADMIN_PASSWORD` from `.env` after this succeeds.

4. Start the server:

   ```bash
   npm run dev
   ```

   The server checks for missing variables at startup. It also connects to MongoDB and starts the auto-confirmation job.

## Security notes

- Never commit `.env`. `.gitignore` already excludes it.
- If a real MongoDB URI or ImageKit key has been pasted into chat, email, or a shared document, rotate it: change the Atlas database user's password and regenerate the ImageKit private key.
- Admin tokens are stored in an HttpOnly cookie. Customers never receive a token.
- Order prices are read from MongoDB at order time. The frontend's price is ignored.
- Tracking and cancellation require the order ID and mobile number together. Mobile numbers alone do not work.
- The 2-hour cancellation window is enforced in the database query, not only in the UI.

## Endpoints

Public:

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/products` | List products (pinned first, then newest) |
| POST | `/api/orders` | Place an order. Body: customerName, mobileNumber, address, productId, quantity |
| POST | `/api/orders/track` | Track an order. Body: orderId, mobileNumber |
| POST | `/api/orders/:orderId/cancel` | Cancel within 2 hours. Body: mobileNumber |
| POST | `/api/help` | Submit a help query. Body: customerName, mobileNumber, message |

Admin (requires login cookie):

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/admin/login` | Log in. Sets the HttpOnly cookie |
| POST | `/api/admin/logout` | Log out |
| GET | `/api/admin/me` | Check session |
| GET | `/api/admin/stats` | Dashboard counts |
| GET | `/api/admin/products` | All products |
| POST | `/api/admin/products` | Create (multipart: fields + `image`) |
| PATCH | `/api/admin/products/:id` | Update (multipart, `image` optional) |
| PATCH | `/api/admin/products/:id/pin` | Pin or unpin. Body: `{ isPinned }` |
| DELETE | `/api/admin/products/:id` | Delete product and its ImageKit image |
| GET | `/api/admin/orders?status=&search=` | List orders with filters |
| PATCH | `/api/admin/orders/:id/status` | Set Confirmed, Dispatched, or Delivered |
| GET | `/api/admin/help` | List help queries |
| PATCH | `/api/admin/help/:id/resolve` | Mark resolved |
| DELETE | `/api/admin/help/:id` | Delete a help query |

## Things to know before deploying

- **Auto-confirmation runs inside the server process** using node-cron. This works on a normal Node host (Render, Railway, a VPS). On serverless platforms such as Vercel, the process sleeps between requests, so the job will not run. In that case, move the job to an external scheduler (for example, a cron service that calls a protected endpoint every minute). Tell me your host and I can adjust it.
- **Cookies across domains.** In production the cookie uses `SameSite=None; Secure`, which requires HTTPS on both the frontend and the API. In development, the frontend's Vite dev server should proxy `/api` to the backend so cookies stay same-origin.
- **Mobile number format.** Validation accepts 10-digit Indian mobile numbers (starting with 6 to 9). Change the regex in `src/utils/validators.js` if you need another format.
- **Order statuses.** Admins can set Confirmed, Dispatched, and Delivered. Cancellation is customer-only, and cancelled orders cannot be changed by the admin.
