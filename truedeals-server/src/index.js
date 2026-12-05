// env.js must be the first import. It loads .env and checks required variables.
import './config/env.js';

import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { connectDB } from './config/db.js';
import routes from './routes.js';
import { shareProduct } from './controllers/shareController.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';
import { startConfirmationJob } from './jobs/confirmPendingOrders.js';
import { startVisitResetJob } from './jobs/resetVisits.js';

const app = express();

// Needed so rate limiting uses the real client IP behind a proxy (Render, Railway, etc.).
app.set('trust proxy', 1);

const allowedOrigins = [
  'https://trendorafind.shop',
  'https://www.trendorafind.shop',
  'http://localhost:5173',
  process.env.CLIENT_URL,
].filter(Boolean).map((o) => o.replace(/\/$/, ''));

app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      // Requests with no origin (such as health checks) are allowed.
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
      return callback(null, false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    // X-Cart-Id is a custom header the cart uses, so it must be allowed too.
    allowedHeaders: ['Content-Type', 'X-Cart-Id'],
  })
);
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.get('/share/product/:id', shareProduct);
app.use('/api', routes);

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

connectDB()
  .then(() => {
    startConfirmationJob();
    startVisitResetJob();
    app.listen(PORT, () => console.log(`Truedeals API running on port ${PORT}`));
  })
  .catch((err) => {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  });
