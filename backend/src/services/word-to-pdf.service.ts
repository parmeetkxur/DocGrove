import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { env, getPythonProcessEnv } from '../config/env';
import { AppError } from '../utils/app-error';
import { hasPdfMagicBytes } from '../utils/file-validation';

const WORD_TO_PDF_SCRIPT_PATH = path.resolve(
  process.cwd(),
  'scripts',
  'word_to_pdf.py'
);

let activeConversions = 0;

export interface WordToPdfOptions {
  inputPath: string;
  outputPath: string;
  signal?: AbortSignal;
}

export interface WordToPdfResult {
  convertedSize: number;
  pages: number;
}

export async function convertWordToPdf({
  inputPath,
  outputPath,
  signal,
}: WordToPdfOptions): Promise<WordToPdfResult> {
  if (activeConversions >= env.maxConcurrentJobs) {
    throw new AppError(
      503,
      'SERVER_BUSY',
      'The converter is busy right now. Please try again in a few seconds.'
    );
  }

  activeConversions += 1;

  try {
    const stdout = await new Promise<string>((resolve, reject) => {
      let settled = false;
      let timedOut = false;
      let aborted = false;
      let out = '';
      let stderr = '';

      const child = spawn(
        env.pythonBinary,
        [WORD_TO_PDF_SCRIPT_PATH, inputPath, outputPath],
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
            'Conversion took too long and was stopped. Try a smaller document.'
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
              'Word to PDF conversion engine is not available on this server.'
            )
          );
          return;
        }
        finish(
          new AppError(
            500,
            'CONVERSION_FAILED',
            'Failed to start the Word to PDF converter.'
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
        if (upperErr.includes('MODULENOTFOUNDERROR')) {
          finish(
            new AppError(
              500,
              'ENGINE_UNAVAILABLE',
              'Word to PDF engine (python-docx / PyMuPDF) is not installed on this server.'
            )
          );
          return;
        }

        finish(
          new AppError(
            422,
            'CORRUPTED_DOCX',
            'This Word (.docx) file appears to be corrupted or unreadable.'
          )
        );
      });
    });

    const stat = await fs.stat(outputPath).catch(() => null);
    if (!stat || stat.size === 0 || !(await hasPdfMagicBytes(outputPath))) {
      throw new AppError(
        422,
        'CORRUPTED_DOCX',
        'Conversion did not produce a valid PDF file.'
      );
    }

    let pages = 1;
    try {
      const parsed = JSON.parse(stdout.trim()) as { pages?: number };
      if (typeof parsed.pages === 'number' && parsed.pages > 0) {
        pages = parsed.pages;
      }
    } catch {
      // Keep default 1
    }

    return {
      convertedSize: stat.size,
      pages,
    };
  } finally {
    activeConversions = Math.max(0, activeConversions - 1);
  }
}
