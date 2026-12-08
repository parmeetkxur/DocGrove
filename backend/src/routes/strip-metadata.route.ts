import { Router } from 'express';
import { stripMetadataController } from '../controllers/strip-metadata.controller';
import { compressRateLimiter } from '../middleware/rate-limit.middleware';
import { uploadPdf } from '../middleware/upload.middleware';

const router = Router();

router.post(
  '/strip-metadata',
  compressRateLimiter,
  uploadPdf,
  stripMetadataController
);

export default router;
