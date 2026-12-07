import { Router } from 'express';
import { splitController } from '../controllers/split.controller';
import { compressRateLimiter } from '../middleware/rate-limit.middleware';
import { uploadPdf } from '../middleware/upload.middleware';

const router = Router();

router.post('/split', compressRateLimiter, uploadPdf, splitController);

export default router;
