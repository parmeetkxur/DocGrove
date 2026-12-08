import { Router } from 'express';
import { imgToPdfController } from '../controllers/img-to-pdf.controller';
import { compressRateLimiter } from '../middleware/rate-limit.middleware';
import { uploadMultipleImages } from '../middleware/upload.middleware';

const router = Router();

router.post(
  '/img-to-pdf',
  compressRateLimiter,
  uploadMultipleImages,
  imgToPdfController
);

export default router;
