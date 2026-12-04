import { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/app-error';
import { safeUnlink } from '../utils/file-cleanup';
import { hasPdfMagicBytes } from '../utils/file-validation';

const VALID_LEVELS = new Set(['low', 'recommended', 'high']);

export async function compressController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const inputPath = req.file?.path;

  try {
    if (!req.file || !inputPath) {
      throw new AppError(400, 'MISSING_FILE', 'Please attach a PDF file.');
    }

    const level = typeof req.body?.level === 'string' ? req.body.level : '';
    if (!VALID_LEVELS.has(level)) {
      throw new AppError(
        400,
        'INVALID_LEVEL',
        'Compression level must be low, recommended, or high.'
      );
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

    // Phase 5 will connect the Ghostscript compression service here.
    res.status(501).json({
      error: {
        code: 'ENGINE_NOT_CONNECTED',
        message: 'PDF validated; Ghostscript compression service will be connected in Phase 5.',
      },
    });
  } catch (err) {
    next(err);
  } finally {
    await safeUnlink(inputPath);
  }
}
