import { createApp } from './app';
import { env } from './config/env';
import { sweepStaleUploads } from './utils/file-cleanup';

async function start(): Promise<void> {
  await sweepStaleUploads();
  const app = createApp();
  app.listen(env.port, () => {
    console.log(`DocGrove backend listening on port ${env.port}`);
  });
}

start();
