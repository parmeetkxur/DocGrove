import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env';
import { errorHandler } from './middleware/error-handler';
import compressRouter from './routes/compress.route';
import healthRouter from './routes/health.route';

export function createApp() {
  const app = express();

  // Trust first proxy (Render/Vercel) for accurate rate-limit IPs
  app.set('trust proxy', 1);

  app.use(helmet());
  app.use(
    cors({
      origin: env.corsOrigin,
      exposedHeaders: [
        'X-Original-Size',
        'X-Compressed-Size',
        'X-Compression-Engine',
        'X-Already-Optimized',
      ],
    })
  );

  app.use('/api', healthRouter);
  app.use('/api', compressRouter);

  app.use(errorHandler);

  return app;
}
