import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { NextFunction, Request, Response } from 'express';
import { SplitMode, splitPdf } from '../services/split.service';
import { AppError } from '../utils/app-error';
import {
  captureBackendEvent,
  getDistinctIdFromRequest,
} from '../utils/analytics';
import { safeUnlink, UPLOADS_DIR } from '../utils/file-cleanup';
import { hasPdfMagicBytes } from '../utils/file-validation';

export async function splitController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const inputPath = req.file?.path;
  const rawMode = String(req.body?.mode || 'all').trim().toLowerCase();
  const mode: SplitMode = rawMode === 'range' ? 'range' : 'all';
  const ranges = typeof req.body?.ranges === 'string' ? req.body.ranges : '';
  const ext = mode === 'range' ? 'pdf' : 'zip';
  const outputPath = path.join(UPLOADS_DIR, `${crypto.randomUUID()}-split.${ext}`);

  const startedAt = Date.now();
  const distinctId = getDistinctIdFromRequest(req);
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
    if (rawMode !== 'all' && rawMode !== 'range') {
      throw new AppError(
        400,
        'INVALID_SPLIT_MODE',
        'Split mode must be "all" or "range".'
      );
    }

    if (!req.file || !inputPath) {
      throw new AppError(400, 'MISSING_FILE', 'Please attach a PDF file.');
    }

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

    const { splitSize, pages, outputFormat } = await splitPdf({
      inputPath,
      outputPath,
      mode,
      ranges,
      signal: abortController.signal,
    });

    if (abortController.signal.aborted) {
      await cleanup();
      return;
    }

    captureBackendEvent(distinctId, 'conversion_completed', {
      tool_name: 'split',
      split_mode: mode,
      output_format: outputFormat,
      original_size_bytes: req.file.size,
      output_size_bytes: splitSize,
      page_count: pages,
      duration_ms: Date.now() - startedAt,
      status: 'success',
    });

    res.status(200);
    if (outputFormat === 'zip') {
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="split-pages.zip"'
      );
    } else {
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename="split.pdf"');
    }
    res.setHeader('X-Original-Size', String(req.file.size));
    res.setHeader('X-Converted-Size', String(splitSize));
    res.setHeader('X-Page-Count', String(pages));

    const stream = fs.createReadStream(outputPath);
    stream.on('error', async () => {
      await cleanup();
      if (!res.headersSent) {
        next(new AppError(500, 'STREAM_ERROR', 'Failed to stream split output.'));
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
    if (!res.headersSent) {
      next(err);
    }
  } finally {
    req.off('close', onClientClose);
  }
}
