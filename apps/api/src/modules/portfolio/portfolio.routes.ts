import { Router } from 'express';

import { rateLimit } from '../../middleware/rateLimit.js';
import * as controller from './portfolio.controller.js';

export function createPortfolioRouter(): Router {
  const router = Router();

  router.post(
    '/contact',
    rateLimit({ name: 'contact', limit: 5, window: '1 h' }),
    controller.contact,
  );

  return router;
}
