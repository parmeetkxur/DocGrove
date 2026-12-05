import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env';
import { errorHandler } from './middleware/error-handler';
import compressRouter from './routes/compress.route';
import healthRouter from './routes/health.route';
import { sweepStaleUploads } from './utils/file-cleanup';

const app = express();

// Trust first proxy (Render/Vercel) for accurate rate-limit IPs
app.set('trust proxy', 1);

app.use(helmet());
app.use(
  cors({
    origin: env.corsOrigin,
    exposedHeaders: ['X-Original-Size', 'X-Compressed-Size'],
  })
);

app.use('/api', healthRouter);
app.use('/api', compressRouter);

app.use(errorHandler);

async function start(): Promise<void> {
  await sweepStaleUploads();
  app.listen(env.port, () => {
    console.log(`DocGrove backend listening on port ${env.port}`);
  });
}

start();
