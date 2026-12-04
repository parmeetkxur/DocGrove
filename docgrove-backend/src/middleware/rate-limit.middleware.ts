import rateLimit from 'express-rate-limit';

export const compressRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (_req, res) => {
    res.status(429).json({
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many compression requests. Please wait a few minutes and try again.',
      },
    });
  },
});
