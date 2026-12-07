import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { env, getPythonProcessEnv } from '../config/env';
import { AppError } from '../utils/app-error';

const SPLIT_SCRIPT_PATH = path.resolve(
  process.cwd(),
  'scripts',
  'split_pdf.py'
);

let activeSplits = 0;

export type SplitMode = 'all' | 'range';

export interface SplitPdfOptions {
  inputPath: string;
  outputPath: string;
  mode: SplitMode;
  ranges?: string;
  signal?: AbortSignal;
}

export interface SplitPdfResult {
  splitSize: number;
  pages: number;
  outputFormat: 'zip' | 'pdf';
}

export async function splitPdf({
  inputPath,
  outputPath,
  mode,
  ranges = '',
  signal,
}: SplitPdfOptions): Promise<SplitPdfResult> {
  if (activeSplits >= env.maxConcurrentJobs) {
    throw new AppError(
      503,
      'SERVER_BUSY',
      'The PDF splitter is busy right now. Please try again in a few seconds.'
    );
  }

  activeSplits += 1;

  try {
    const args = [SPLIT_SCRIPT_PATH, inputPath, outputPath, mode];
    if (mode === 'range') {
      args.push(ranges);
    }

    const stdout = await new Promise<string>((resolve, reject) => {
      let settled = false;
      let timedOut = false;
      let aborted = false;
      let out = '';
      let stderr = '';

      const child = spawn(env.pythonBinary, args, {
        stdio: ['ignore', 'pipe', 'pipe'],
        windowsHide: true,
        env: getPythonProcessEnv(),
      });

      const finish = (err?: Error) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        signal?.removeEventListener('abort', onAbort);
        if (err) reject(err);
        else resolve(out);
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
            'Splitting took too long and was stopped. Try a smaller PDF.'
          )
        );
      }, env.compressionTimeoutMs);

      child.stdout.on('data', (chunk: Buffer) => {
        if (out.length < 4096) out += chunk.toString('utf8');
      });

      child.stderr.on('data', (chunk: Buffer) => {
        if (stderr.length < 4096) stderr += chunk.toString('utf8');
      });

      child.on('error', (err: NodeJS.ErrnoException) => {
        if (err.code === 'ENOENT') {
          finish(
            new AppError(
              500,
              'ENGINE_UNAVAILABLE',
              'PDF split engine is not available on this server.'
            )
          );
          return;
        }
        finish(
          new AppError(
            500,
            'SPLIT_FAILED',
            'Failed to start the PDF split engine.'
          )
        );
      });

      child.on('close', (code) => {
        if (settled || timedOut || aborted) return;
        if (code === 0) {
          finish();
          return;
        }

        const upperErr = stderr.toUpperCase();
        if (
          code === 2 ||
          upperErr.includes('ENCRYPTED_PDF') ||
          upperErr.includes('PASSWORD')
        ) {
          finish(
            new AppError(
              422,
              'ENCRYPTED_PDF',
              'This PDF is password-protected. Please unlock it before splitting.'
            )
          );
          return;
        }

        if (code === 4 || upperErr.includes('INVALID_PAGE_RANGE')) {
          const detail = stderr.replace(/^INVALID_PAGE_RANGE:\s*/i, '').trim();
          finish(
            new AppError(
              400,
              'INVALID_PAGE_RANGE',
              detail || 'Please enter a valid page range (e.g. 1-3, 5).'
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
        'Split produced an empty output file.'
      );
    }

    let pages = 1;
    let outputFormat: 'zip' | 'pdf' = mode === 'range' ? 'pdf' : 'zip';
    try {
      const parsed = JSON.parse(stdout.trim()) as {
        pages?: number;
        output_format?: 'zip' | 'pdf';
      };
      if (typeof parsed.pages === 'number' && parsed.pages > 0) {
        pages = parsed.pages;
      }
      if (parsed.output_format === 'zip' || parsed.output_format === 'pdf') {
        outputFormat = parsed.output_format;
      }
    } catch {
      // Keep defaults if stdout metadata couldn't be parsed
    }

    return {
      splitSize: stat.size,
      pages,
      outputFormat,
    };
  } finally {
    activeSplits = Math.max(0, activeSplits - 1);
  }
}
