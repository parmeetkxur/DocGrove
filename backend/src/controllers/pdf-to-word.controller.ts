import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { NextFunction, Request, Response } from 'express';
import { convertPdfToWord } from '../services/pdf-to-word.service';
import { AppError } from '../utils/app-error';
import {
  captureBackendEvent,
  getDistinctIdFromRequest,
} from '../utils/analytics';
import { safeUnlink, UPLOADS_DIR } from '../utils/file-cleanup';
import { hasPdfMagicBytes } from '../utils/file-validation';

export async function pdfToWordController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const inputPath = req.file?.path;
  const outputPath = path.join(UPLOADS_DIR, `${crypto.randomUUID()}-out.docx`);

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

    const { convertedSize, pages } = await convertPdfToWord({
      inputPath,
      outputPath,
      signal: abortController.signal,
    });

    if (abortController.signal.aborted) {
      await cleanup();
      return;
    }

    captureBackendEvent(distinctId, 'conversion_completed', {
      tool_name: 'pdf-to-word',
      original_size_bytes: req.file.size,
      output_size_bytes: convertedSize,
      page_count: pages,
      duration_ms: Date.now() - startedAt,
      status: 'success',
    });

    res.status(200);
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    );
    res.setHeader('Content-Disposition', 'attachment; filename="converted.docx"');
    res.setHeader('X-Original-Size', String(req.file.size));
    res.setHeader('X-Converted-Size', String(convertedSize));
    res.setHeader('X-Page-Count', String(pages));

    const stream = fs.createReadStream(outputPath);
    stream.on('error', async () => {
      await cleanup();
      if (!res.headersSent) {
        next(new AppError(500, 'STREAM_ERROR', 'Failed to stream Word document.'));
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
