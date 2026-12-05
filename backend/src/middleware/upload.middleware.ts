import crypto from 'node:crypto';
import multer from 'multer';
import { env } from '../config/env';
import { AppError } from '../utils/app-error';
import { UPLOADS_DIR } from '../utils/file-cleanup';
import { isPdfExtension, isPdfMime } from '../utils/file-validation';

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (_req, _file, cb) => {
    cb(null, `${crypto.randomUUID()}.pdf`);
  },
});

export const uploadPdf = multer({
  storage,
  limits: {
    fileSize: env.maxFileSizeMb * 1024 * 1024,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (!isPdfExtension(file.originalname)) {
      cb(new AppError(400, 'INVALID_EXTENSION', 'Only .pdf files are allowed.'));
      return;
    }
    if (!isPdfMime(file.mimetype)) {
      cb(
        new AppError(
          400,
          'INVALID_MIME_TYPE',
          'File must have application/pdf MIME type.'
        )
      );
      return;
    }
    cb(null, true);
  },
}).single('file');
