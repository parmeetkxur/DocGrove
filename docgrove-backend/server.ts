import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './src/config/env';
import healthRouter from './src/routes/health.route';

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: env.corsOrigin,
    exposedHeaders: ['X-Original-Size', 'X-Compressed-Size'],
  })
);

app.use('/api', healthRouter);

app.listen(env.port, () => {
  console.log(`DocGrove backend listening on port ${env.port}`);
});
