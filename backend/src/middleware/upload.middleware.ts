import crypto from 'node:crypto';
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
