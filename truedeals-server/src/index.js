// env.js must be the first import. It loads .env and checks required variables.
import './config/env.js';

import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { connectDB } from './config/db.js';
import routes from './routes.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';
import { startConfirmationJob } from './jobs/confirmPendingOrders.js';

const app = express();

// Needed so rate limiting uses the real client IP behind a proxy (Render, Railway, etc.).
app.set('trust proxy', 1);

app.use(helmet());
app.use(
  cors({
    origin: ["http://localhost:3000", "https://trendorafind.vercel.app", "https://www.trendorafind.shop"],
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
  })
);
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api', routes);

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

connectDB()
  .then(() => {
    startConfirmationJob();
    app.listen(PORT, () => console.log(`Truedeals API running on port ${PORT}`));
  })
  .catch((err) => {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  });
