import fs from 'node:fs';
import path from 'node:path';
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

function resolveDefaultPythonBinary(): string {
  const venvPython = path.resolve(
    process.cwd(),
    '.venv',
    process.platform === 'win32' ? 'Scripts' : 'bin',
    process.platform === 'win32' ? 'python.exe' : 'python'
  );
  if (fs.existsSync(venvPython)) {
    return venvPython;
  }
  return process.platform === 'win32' ? 'python' : 'python3';
}

export function getPythonProcessEnv(): NodeJS.ProcessEnv {
  const pydepsDir = path.resolve(process.cwd(), 'pydeps');
  if (!fs.existsSync(pydepsDir)) {
    return process.env;
  }
  const existing = process.env.PYTHONPATH;
  return {
    ...process.env,
    PYTHONPATH: existing ? `${pydepsDir}${path.delimiter}${existing}` : pydepsDir,
  };
}

export const env = {
  port: Number(process.env.PORT) || 4000,
  corsOrigin: parseCorsOrigin(process.env.CORS_ORIGIN),
  pythonBinary: process.env.PYTHON_BINARY || resolveDefaultPythonBinary(),
  maxFileSizeMb: Number(process.env.MAX_FILE_SIZE_MB) || 25,
  compressionTimeoutMs: Number(process.env.COMPRESSION_TIMEOUT_MS) || 180_000,
  maxConcurrentJobs: Number(process.env.MAX_CONCURRENT_JOBS) || 2,
  posthogApiKey: (process.env.POSTHOG_API_KEY || '').trim(),
  posthogHost: (process.env.POSTHOG_HOST || 'https://us.i.posthog.com').trim(),
};
