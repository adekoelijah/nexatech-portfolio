import { Router } from 'express';

import { isDatabaseConnected } from './config/db.js';
import { AppError } from './lib/errors.js';
import { sendData } from './lib/http.js';
import { createAdminRouter } from './modules/admin/index.js';
import { createAccountRouter, createAuthRouter } from './modules/auth/index.js';
import { createCertificatesRouter } from './modules/certificates/certificate.routes.js';
import { createInstructorsRouter, createStudioRouter } from './modules/instructors/index.js';
import { createLearningRouter } from './modules/learning/index.js';
// Imported from the routes file: the learning module reads the live module's index.
import { createLiveRouter } from './modules/live/live.routes.js';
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
  router.use('/account', createAccountRouter());
  router.use('/admin', createAdminRouter());
  router.use('/instructors', createInstructorsRouter());
  router.use('/instructor', createStudioRouter());
  router.use('/learning', createLearningRouter());
  router.use('/certificates', createCertificatesRouter());
  router.use('/', createLiveRouter());
  router.use('/', createPortfolioRouter());

  return router;
}
