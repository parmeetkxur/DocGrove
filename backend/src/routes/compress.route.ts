import { Router } from 'express';
import { compressController } from '../controllers/compress.controller';
import { compressRateLimiter } from '../middleware/rate-limit.middleware';
import { uploadPdf } from '../middleware/upload.middleware';

const router = Router();

router.post('/compress', compressRateLimiter, uploadPdf, compressController);

export default router;
