import { Router } from 'express';
import { pdfToJpgController } from '../controllers/pdf-to-jpg.controller';
import { compressRateLimiter } from '../middleware/rate-limit.middleware';
import { uploadPdf } from '../middleware/upload.middleware';

const router = Router();

router.post('/pdf-to-jpg', compressRateLimiter, uploadPdf, pdfToJpgController);

export default router;
