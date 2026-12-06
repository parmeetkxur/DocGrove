import { Router } from 'express';
import { wordToPdfController } from '../controllers/word-to-pdf.controller';
import { compressRateLimiter } from '../middleware/rate-limit.middleware';
import { uploadDocx } from '../middleware/upload.middleware';

const router = Router();

router.post('/word-to-pdf', compressRateLimiter, uploadDocx, wordToPdfController);

export default router;
