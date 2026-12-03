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

app.use(helmet());
app.use(compression());
app.use(
  cors({
    origin: Array.from(
      new Set(
        [
          ENV.FRONTEND_URL,
          ENV.ADMIN_URL,
          'http://localhost:3000',
          'http://localhost:3001',
        ].filter(Boolean)
      )
    ),
    credentials: true,
  })
);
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
