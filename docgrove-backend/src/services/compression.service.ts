import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import { env } from '../config/env';
import { AppError } from '../utils/app-error';
import { hasPdfMagicBytes } from '../utils/file-validation';

export type CompressionLevel = 'low' | 'recommended' | 'high';

const LEVEL_PRESETS: Record<CompressionLevel, string> = {
  low: '/prepress',
  recommended: '/ebook',
  high: '/screen',
};

let activeJobs = 0;

export function getActiveJobCount(): number {
  return activeJobs;
}

export interface CompressOptions {
  inputPath: string;
  outputPath: string;
  level: CompressionLevel;
  signal?: AbortSignal;
}

export interface CompressResult {
  compressedSize: number;
}

export async function compressPdf({
  inputPath,
  outputPath,
  level,
  signal,
}: CompressOptions): Promise<CompressResult> {
  if (activeJobs >= env.maxConcurrentJobs) {
    throw new AppError(
      503,
      'SERVER_BUSY',
      'The paper press is busy right now. Please try again in a few seconds.'
    );
  }

  activeJobs += 1;
  const preset = LEVEL_PRESETS[level];

  const args = [
    '-sDEVICE=pdfwrite',
    '-dCompatibilityLevel=1.4',
    `-dPDFSETTINGS=${preset}`,
    '-dSAFER',
    '-dBATCH',
    '-dNOPAUSE',
    '-dQUIET',
    `-sOutputFile=${outputPath}`,
    inputPath,
  ];

  try {
    await new Promise<void>((resolve, reject) => {
      let settled = false;
      let timedOut = false;
      let aborted = false;
      let stderr = '';

      const child = spawn(env.gsBinary, args, {
        stdio: ['ignore', 'ignore', 'pipe'],
        windowsHide: true,
      });

      const finish = (err?: Error) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        signal?.removeEventListener('abort', onAbort);
        if (err) reject(err);
        else resolve();
      };

      const onAbort = () => {
        aborted = true;
        child.kill('SIGKILL');
        finish(new AppError(499, 'CLIENT_ABORTED', 'Request was cancelled.'));
      };

      if (signal?.aborted) {
        onAbort();
        return;
      }
      signal?.addEventListener('abort', onAbort, { once: true });

      const timer = setTimeout(() => {
        timedOut = true;
        child.kill('SIGKILL');
        finish(
          new AppError(
            504,
            'PROCESSING_TIMEOUT',
            'Compression took too long and was stopped. Try a smaller PDF.'
          )
        );
      }, env.gsTimeoutMs);

      child.stderr.on('data', (chunk: Buffer) => {
        if (stderr.length < 4096) {
          stderr += chunk.toString('utf8');
        }
      });

      child.on('error', (err: NodeJS.ErrnoException) => {
        if (err.code === 'ENOENT') {
          finish(
            new AppError(
              500,
              'ENGINE_UNAVAILABLE',
              'PDF compression engine is not available on this server.'
            )
          );
          return;
        }
        finish(
          new AppError(
            500,
            'COMPRESSION_FAILED',
            'Failed to start the PDF compression engine.'
          )
        );
      });

      child.on('close', (code) => {
        if (settled || timedOut || aborted) return;
        if (code === 0) {
          finish();
          return;
        }

        const lowerErr = stderr.toLowerCase();
        if (lowerErr.includes('password') || lowerErr.includes('encrypted')) {
          finish(
            new AppError(
              422,
              'ENCRYPTED_PDF',
              'This PDF is password-protected. Please unlock it before compressing.'
            )
          );
          return;
        }

        finish(
          new AppError(
            422,
            'CORRUPTED_PDF',
            'This PDF appears to be corrupted or unreadable.'
          )
        );
      });
    });

    const stat = await fs.stat(outputPath).catch(() => null);
    if (!stat || stat.size === 0) {
      throw new AppError(
        422,
        'CORRUPTED_PDF',
        'Compression produced an empty output. The PDF may be corrupted.'
      );
    }

    const validOutput = await hasPdfMagicBytes(outputPath);
    if (!validOutput) {
      throw new AppError(
        500,
        'INVALID_OUTPUT',
        'Compression did not produce a valid PDF file.'
      );
    }

    return { compressedSize: stat.size };
  } finally {
    activeJobs = Math.max(0, activeJobs - 1);
  }
}
