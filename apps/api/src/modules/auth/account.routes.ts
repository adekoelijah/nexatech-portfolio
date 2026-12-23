import { Router } from 'express';

import { authenticate } from '../../middleware/authenticate.js';
import { rateLimit } from '../../middleware/rateLimit.js';
import * as controller from './account.controller.js';

export function createAccountRouter(): Router {
  const router = Router();
  const writeLimit = rateLimit({ name: 'account', limit: 20, window: '15 m' });
  // Guessing the current password from a stolen session must be slow.
  const passwordLimit = rateLimit({ name: 'password-change', limit: 5, window: '15 m' });

  router.use(authenticate);
  router.get('/', controller.get);
  router.patch('/', writeLimit, controller.updateProfile);
  router.patch('/preferences', writeLimit, controller.updatePreferences);
  router.delete('/connections/:provider', writeLimit, controller.disconnect);
  router.post('/password', passwordLimit, controller.changePassword);
  router.delete('/sessions', writeLimit, controller.revokeOthers);
  router.delete('/sessions/:id', writeLimit, controller.revokeOne);

  return router;
}
