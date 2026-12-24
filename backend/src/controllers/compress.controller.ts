import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { NextFunction, Request, Response } from 'express';
import {
  CompressionLevel,
  compressPdf,
} from '../services/compression.service';
import { AppError } from '../utils/app-error';
import {
  captureBackendEvent,
  getDistinctIdFromRequest,
} from '../utils/analytics';
import { safeUnlink, UPLOADS_DIR } from '../utils/file-cleanup';
import { hasPdfMagicBytes } from '../utils/file-validation';

const VALID_LEVELS = new Set<CompressionLevel>([
  'low',
  'light',
  'lossless',
  'recommended',
  'high',
  'extreme',
]);

export async function compressController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const inputPath = req.file?.path;
  const outputPath = path.join(UPLOADS_DIR, `${crypto.randomUUID()}-out.pdf`);

  const startedAt = Date.now();
  const distinctId = getDistinctIdFromRequest(req);
  let selectedLevel = 'unknown';

  const abortController = new AbortController();
  const cleanup = async () => {
    await Promise.all([safeUnlink(inputPath), safeUnlink(outputPath)]);
  };

  const onClientClose = () => {
    if (!res.writableEnded) {
      abortController.abort();
      void cleanup();
    }
  };
  req.on('close', onClientClose);

  try {
    if (!req.file || !inputPath) {
      throw new AppError(400, 'MISSING_FILE', 'Please attach a PDF file.');
    }

    const rawLevel = typeof req.body?.level === 'string' ? req.body.level : '';
    if (!VALID_LEVELS.has(rawLevel as CompressionLevel)) {
      throw new AppError(
        400,
        'INVALID_LEVEL',
        'Compression level must be low, recommended, or high.'
      );
    }
    const level = rawLevel as CompressionLevel;
    selectedLevel = level;

    if (req.file.size === 0) {
      throw new AppError(400, 'EMPTY_FILE', 'The uploaded PDF file is empty.');
    }

    const validMagic = await hasPdfMagicBytes(inputPath);
    if (!validMagic) {
      throw new AppError(
        400,
        'INVALID_PDF_SIGNATURE',
        'The uploaded file is not a valid PDF (missing %PDF- signature).'
      );
    }

    const { compressedSize, engine, alreadyOptimized } = await compressPdf({
      inputPath,
      outputPath,
      level,
      signal: abortController.signal,
    });

    if (abortController.signal.aborted) {
      await cleanup();
      return;
    }

    const originalSize = req.file.size;
    const savedPct =
      originalSize > 0
        ? Math.max(
            0,
            Math.round(((originalSize - compressedSize) / originalSize) * 1000) /
              10
          )
        : 0;

    captureBackendEvent(distinctId, 'compression_completed', {
      tool_name: 'compress',
      compression_level: level,
      compression_engine: engine,
      original_size_bytes: originalSize,
      compressed_size_bytes: compressedSize,
      compression_percentage_saved: savedPct,
      already_optimized: alreadyOptimized,
      duration_ms: Date.now() - startedAt,
      status: 'success',
    });

    res.status(200);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="compressed.pdf"');
    res.setHeader('X-Original-Size', String(req.file.size));
    res.setHeader('X-Compressed-Size', String(compressedSize));
    res.setHeader('X-Compression-Engine', engine);
    res.setHeader('X-Already-Optimized', String(alreadyOptimized));

    const stream = fs.createReadStream(outputPath);
    stream.on('error', async () => {
      await cleanup();
      if (!res.headersSent) {
        next(new AppError(500, 'STREAM_ERROR', 'Failed to stream compressed PDF.'));
      } else {
        res.destroy();
      }
    });
    stream.on('close', () => {
      void cleanup();
    });

    stream.pipe(res);
  } catch (err) {
    await cleanup();
    const errorCode = err instanceof AppError ? err.code : 'INTERNAL_ERROR';
    if (errorCode !== 'CLIENT_ABORTED') {
      captureBackendEvent(distinctId, 'compression_failed', {
        tool_name: 'compress',
        compression_level: selectedLevel,
        error_code: errorCode,
        original_size_bytes: req.file?.size ?? 0,
        duration_ms: Date.now() - startedAt,
        status: 'failed',
      });
    }
    if (!res.headersSent) {
      next(err);
    }
  } finally {
    req.off('close', onClientClose);
  }
}
