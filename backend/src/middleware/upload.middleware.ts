import crypto from 'node:crypto';
import path from 'node:path';
import multer from 'multer';
import { env } from '../config/env';
import { AppError } from '../utils/app-error';
import { UPLOADS_DIR } from '../utils/file-cleanup';
import {
  isDocxExtension,
  isDocxMime,
  isPdfExtension,
  isPdfMime,
} from '../utils/file-validation';

function makeStorage(ext: string) {
  return multer.diskStorage({
    destination: (_req, _file, cb) => {
      cb(null, UPLOADS_DIR);
    },
    filename: (_req, _file, cb) => {
      cb(null, `${crypto.randomUUID()}.${ext}`);
    },
  });
}

function pdfFileFilter(
  _req: Express.Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback
) {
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
}

export const uploadPdf = multer({
  storage: makeStorage('pdf'),
  limits: {
    fileSize: env.maxFileSizeMb * 1024 * 1024,
    files: 1,
  },
  fileFilter: pdfFileFilter,
}).single('file');

export const uploadMultiplePdfs = multer({
  storage: makeStorage('pdf'),
  limits: {
    fileSize: env.maxFileSizeMb * 1024 * 1024,
    files: 20,
  },
  fileFilter: pdfFileFilter,
}).array('files', 20);

export const uploadDocx = multer({
  storage: makeStorage('docx'),
  limits: {
    fileSize: env.maxFileSizeMb * 1024 * 1024,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (!isDocxExtension(file.originalname)) {
      cb(new AppError(400, 'INVALID_EXTENSION', 'Only .docx files are allowed.'));
      return;
    }
    if (!isDocxMime(file.mimetype)) {
      cb(
        new AppError(
          400,
          'INVALID_MIME_TYPE',
          'File must be a valid Word (.docx) document.'
        )
      );
      return;
    }
    cb(null, true);
  },
}).single('file');

const ALLOWED_IMAGE_EXTS = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.gif',
  '.bmp',
  '.tif',
  '.tiff',
  '.svg',
  '.pnm',
  '.pgm',
  '.ppm',
]);

export const uploadMultipleImages = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => {
      cb(null, UPLOADS_DIR);
    },
    filename: (_req, file, cb) => {
      const rawExt = path.extname(file.originalname || '').toLowerCase();
      const safeExt = ALLOWED_IMAGE_EXTS.has(rawExt) ? rawExt : '.img';
      cb(null, `${crypto.randomUUID()}${safeExt}`);
    },
  }),
  limits: {
    fileSize: env.maxFileSizeMb * 1024 * 1024,
    files: 20,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const isImageMime = (file.mimetype || '').toLowerCase().startsWith('image/');
    if (!ALLOWED_IMAGE_EXTS.has(ext) && !isImageMime) {
      cb(
        new AppError(
          400,
          'INVALID_EXTENSION',
          'Only image files (JPG, PNG, WebP, GIF, BMP, TIFF, SVG) are allowed.'
        )
      );
      return;
    }
    cb(null, true);
  },
}).array('files', 20);
