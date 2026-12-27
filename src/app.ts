import express, { type Request } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import apiRoutes from './routes';
import { errorHandler } from './middlewares/errorHandler';
import { notFound } from './middlewares/notFound';
import { ENV } from './config/env';

const app = express();

const normalizeOrigin = (value?: string): string[] =>
  (value || '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);

const allowedOrigins = new Set(
  [
    ...normalizeOrigin(ENV.FRONTEND_URL),
    ...normalizeOrigin(ENV.ADMIN_URL),
    'http://localhost:3000',
    'http://localhost:3001',
  ].filter(Boolean)
);

app.use(helmet());
app.use(compression());
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) {
        return callback(null, true);
      }

      const normalized = origin.replace(/\/+$/, '');
      const withoutWww = normalized.replace(/^https?:\/\/www\./, (match) =>
        match.replace('www.', '')
      );
      const withWww = normalized.replace(/^(https?:\/\/)/, '$1www.');

      const isAllowed =
        allowedOrigins.has(normalized) ||
        allowedOrigins.has(withoutWww) ||
        allowedOrigins.has(withWww);

      return callback(null, isAllowed);
    },
    credentials: true,
  })
);
app.use('/api/payments/webhook', express.raw({ type: 'application/json', limit: '1mb' }));
app.use(
  express.json({
    limit: '50mb',
    verify: (req, _res, buf) => {
      (req as Request & { rawBody?: Buffer }).rawBody = buf;
    },
  })
);
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use(cookieParser());

app.use('/api', apiRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
