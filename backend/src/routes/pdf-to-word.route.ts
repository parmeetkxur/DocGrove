import { Router } from 'express';
import { pdfToWordController } from '../controllers/pdf-to-word.controller';
import { compressRateLimiter } from '../middleware/rate-limit.middleware';
import { uploadPdf } from '../middleware/upload.middleware';

const router = Router();

router.post('/pdf-to-word', compressRateLimiter, uploadPdf, pdfToWordController);

export default router;
