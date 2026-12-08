import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env';
import { errorHandler } from './middleware/error-handler';
import compressRouter from './routes/compress.route';
import healthRouter from './routes/health.route';
import imgToPdfRouter from './routes/img-to-pdf.route';
import mergeRouter from './routes/merge.route';
import pdfToJpgRouter from './routes/pdf-to-jpg.route';
import pdfToWordRouter from './routes/pdf-to-word.route';
import splitRouter from './routes/split.route';
import stripMetadataRouter from './routes/strip-metadata.route';
import wordToPdfRouter from './routes/word-to-pdf.route';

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
        'X-Converted-Size',
        'X-Page-Count',
      ],
    })
  );

  app.get('/', (_req, res) => {
    res.status(200).json({ status: 'ok', service: 'docgrove-backend' });
  });

  app.use('/api', healthRouter);
  app.use('/api', compressRouter);
  app.use('/api', pdfToWordRouter);
  app.use('/api', wordToPdfRouter);
  app.use('/api', mergeRouter);
  app.use('/api', splitRouter);
  app.use('/api', pdfToJpgRouter);
  app.use('/api', imgToPdfRouter);
  app.use('/api', stripMetadataRouter);

  app.use(errorHandler);

  return app;
}
