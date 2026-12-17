import { Router } from 'express';

import { authenticate } from '../../middleware/authenticate.js';
import { rateLimit } from '../../middleware/rateLimit.js';
import * as controller from './instructors.controller.js';

export function createInstructorsRouter(): Router {
  const router = Router();

  router.get('/applications/me', authenticate, controller.status);
  router.post(
    '/applications',
    authenticate,
    rateLimit({ name: 'teach-apply', limit: 5, window: '1 h' }),
    controller.apply,
  );

  return router;
}
