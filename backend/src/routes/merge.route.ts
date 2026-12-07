import { Router } from 'express';
import { mergeController } from '../controllers/merge.controller';
import { compressRateLimiter } from '../middleware/rate-limit.middleware';
import { uploadMultiplePdfs } from '../middleware/upload.middleware';

const router = Router();

router.post('/merge', compressRateLimiter, uploadMultiplePdfs, mergeController);

export default router;
