import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { env, getPythonProcessEnv } from '../config/env';
import { AppError } from '../utils/app-error';

const MERGE_SCRIPT_PATH = path.resolve(
  process.cwd(),
  'scripts',
  'merge_pdfs.py'
);

let activeMerges = 0;

export interface MergePdfsOptions {
  inputPaths: string[];
  outputPath: string;
  signal?: AbortSignal;
}

export interface MergePdfsResult {
  mergedSize: number;
  pages: number;
}

export async function mergePdfs({
  inputPaths,
  outputPath,
  signal,
}: MergePdfsOptions): Promise<MergePdfsResult> {
  if (activeMerges >= env.maxConcurrentJobs) {
    throw new AppError(
      503,
      'SERVER_BUSY',
      'The PDF merger is busy right now. Please try again in a few seconds.'
    );
  }

  activeMerges += 1;

  try {
    const stdout = await new Promise<string>((resolve, reject) => {
      let settled = false;
      let timedOut = false;
      let aborted = false;
      let out = '';
      let stderr = '';

      const child = spawn(
        env.pythonBinary,
        [MERGE_SCRIPT_PATH, outputPath, ...inputPaths],
        {
          stdio: ['ignore', 'pipe', 'pipe'],
          windowsHide: true,
          env: getPythonProcessEnv(),
        }
      );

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
            'Merging took too long and was stopped. Try fewer or smaller PDFs.'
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
              'PDF merge engine is not available on this server.'
            )
          );
          return;
        }
        finish(
          new AppError(
            500,
            'MERGE_FAILED',
            'Failed to start the PDF merge engine.'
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
              'One or more PDFs are password-protected. Please unlock them before merging.'
            )
          );
          return;
        }

        finish(
          new AppError(
            422,
            'CORRUPTED_PDF',
            'One or more PDFs appear to be corrupted or unreadable.'
          )
        );
      });
    });

    const stat = await fs.stat(outputPath).catch(() => null);
    if (!stat || stat.size === 0) {
      throw new AppError(
        422,
        'CORRUPTED_PDF',
        'Merge produced an empty PDF document.'
      );
    }

    let pages = 1;
    try {
      const parsed = JSON.parse(stdout.trim()) as { pages?: number };
      if (typeof parsed.pages === 'number' && parsed.pages > 0) {
        pages = parsed.pages;
      }
    } catch {
      // Default to 1 if stdout metadata couldn't be parsed
    }

    return {
      mergedSize: stat.size,
      pages,
    };
  } finally {
    activeMerges = Math.max(0, activeMerges - 1);
  }
}
