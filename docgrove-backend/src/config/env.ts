import dotenv from 'dotenv';

dotenv.config();

export const env = {
  port: Number(process.env.PORT) || 4000,
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  gsBinary: process.env.GS_BINARY || (process.platform === 'win32' ? 'gswin64c' : 'gs'),
  maxFileSizeMb: Number(process.env.MAX_FILE_SIZE_MB) || 50,
  gsTimeoutMs: Number(process.env.GS_TIMEOUT_MS) || 60_000,
  maxConcurrentJobs: Number(process.env.MAX_CONCURRENT_JOBS) || 2,
};
