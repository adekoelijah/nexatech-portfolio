import { Router } from 'express';

import { isDatabaseConnected } from './config/db.js';
import { AppError } from './lib/errors.js';
import { sendData } from './lib/http.js';
import { createAuthRouter } from './modules/auth/index.js';
import { createPortfolioRouter } from './modules/portfolio/index.js';

/** Mounts every module under /v1. */
export function createRouter(): Router {
  const router = Router();

  router.get('/health', (_req, res) => {
    if (!isDatabaseConnected()) {
      throw new AppError(503, 'INTERNAL_ERROR', 'Database is not connected');
    }
    sendData(res, { status: 'ok' });
  });

  router.use('/auth', createAuthRouter());
  router.use('/', createPortfolioRouter());

  return router;
}
