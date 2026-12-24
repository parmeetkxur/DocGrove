import { createApp } from './app';
import { env } from './config/env';
import { shutdownAnalytics } from './utils/analytics';
import { sweepStaleUploads } from './utils/file-cleanup';

async function start(): Promise<void> {
  await sweepStaleUploads();
  const app = createApp();
  const server = app.listen(env.port, () => {
    console.log(`DocGrove backend listening on port ${env.port}`);
  });

  const handleShutdown = () => {
    server.close(() => {
      void shutdownAnalytics().finally(() => process.exit(0));
    });
  };

  process.on('SIGTERM', handleShutdown);
  process.on('SIGINT', handleShutdown);
}

start();
