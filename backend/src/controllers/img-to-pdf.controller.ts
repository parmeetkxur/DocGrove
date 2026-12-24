import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { NextFunction, Request, Response } from 'express';
import { convertImagesToPdf } from '../services/img-to-pdf.service';
import { AppError } from '../utils/app-error';
import {
  captureBackendEvent,
  getDistinctIdFromRequest,
} from '../utils/analytics';
import { safeUnlink, UPLOADS_DIR } from '../utils/file-cleanup';

export async function imgToPdfController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const uploadedFiles = Array.isArray(req.files) ? req.files : [];
  const inputPaths = uploadedFiles.map((f) => f.path);
  const outputPath = path.join(
    UPLOADS_DIR,
    `${crypto.randomUUID()}-images.pdf`
  );

  const startedAt = Date.now();
  const distinctId = getDistinctIdFromRequest(req);
  const abortController = new AbortController();
  const cleanup = async () => {
    await Promise.all([
      ...inputPaths.map((p) => safeUnlink(p)),
      safeUnlink(outputPath),
    ]);
  };

  const onClientClose = () => {
    if (!res.writableEnded) {
      abortController.abort();
      void cleanup();
    }
  };
  req.on('close', onClientClose);

  try {
    if (uploadedFiles.length < 1) {
      throw new AppError(
        400,
        'MISSING_FILE',
        'Please attach at least 1 image file.'
      );
    }

    let totalOriginalSize = 0;
    for (const file of uploadedFiles) {
      if (file.size === 0) {
        throw new AppError(
          400,
          'EMPTY_FILE',
          `The uploaded image "${file.originalname}" is empty.`
        );
      }
      totalOriginalSize += file.size;
    }

    const { convertedSize, pages } = await convertImagesToPdf({
      inputPaths,
      outputPath,
      signal: abortController.signal,
    });

    if (abortController.signal.aborted) {
      await cleanup();
      return;
    }

    captureBackendEvent(distinctId, 'conversion_completed', {
      tool_name: 'img-to-pdf',
      file_count: uploadedFiles.length,
      original_size_bytes: totalOriginalSize,
      output_size_bytes: convertedSize,
      page_count: pages,
      duration_ms: Date.now() - startedAt,
      status: 'success',
    });

    res.status(200);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="images.pdf"');
    res.setHeader('X-Original-Size', String(totalOriginalSize));
    res.setHeader('X-Converted-Size', String(convertedSize));
    res.setHeader('X-Page-Count', String(pages));

    const stream = fs.createReadStream(outputPath);
    stream.on('error', async () => {
      await cleanup();
      if (!res.headersSent) {
        next(new AppError(500, 'STREAM_ERROR', 'Failed to stream PDF.'));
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
