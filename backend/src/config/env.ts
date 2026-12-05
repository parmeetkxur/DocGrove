import dotenv from 'dotenv';

dotenv.config();

function parseCorsOrigin(raw: string | undefined): string | string[] {
  const value = (raw || 'http://localhost:3000').trim();
  const origins = value
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  if (origins.length <= 1) return origins[0] || 'http://localhost:3000';
  return origins;
}

export const env = {
  port: Number(process.env.PORT) || 4000,
  corsOrigin: parseCorsOrigin(process.env.CORS_ORIGIN),
  gsBinary: process.env.GS_BINARY || (process.platform === 'win32' ? 'gswin64c' : 'gs'),
  maxFileSizeMb: Number(process.env.MAX_FILE_SIZE_MB) || 50,
  gsTimeoutMs: Number(process.env.GS_TIMEOUT_MS) || 60_000,
  maxConcurrentJobs: Number(process.env.MAX_CONCURRENT_JOBS) || 2,
};
