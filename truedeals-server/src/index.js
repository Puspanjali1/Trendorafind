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

app.use(helmet());
// Addresses allowed to call the API. The www and non-www shop addresses are both included.
const allowedOrigins = [
  'https://trendorafind.shop',
  'https://www.trendorafind.shop',
  'http://localhost:5173',
  process.env.CLIENT_URL,
]
  .filter(Boolean)
  .map((o) => o.replace(/\/$/, ''));

app.use(
  cors({
    origin(origin, callback) {
      // Requests without an origin (health checks, server tools) are allowed.
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
      return callback(null, false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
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
    app.listen(PORT, () => console.log(`Trendorafind API running on port ${PORT}`));
  })
  .catch((err) => {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  });
