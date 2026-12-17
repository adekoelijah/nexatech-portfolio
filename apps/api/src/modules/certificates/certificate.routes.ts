import { Router } from 'express';

import { authenticate } from '../../middleware/authenticate.js';
import { rateLimit } from '../../middleware/rateLimit.js';
import * as c from './certificate.controller.js';

export function createCertificatesRouter(): Router {
  const router = Router();
  const lookups = rateLimit({ name: 'certificate-verify', limit: 600, window: '1 m' });

  router.get('/verify/:serial', lookups, c.verify);
  router.get('/:serial', authenticate, c.own);

  return router;
}
