import { Router } from 'express';

import { authenticate } from '../../middleware/authenticate.js';
import { emailKey, rateLimit } from '../../middleware/rateLimit.js';
import * as controller from './auth.controller.js';
import * as oauth from './oauth.controller.js';

export function createAuthRouter(): Router {
  const router = Router();

  const signInLimit = rateLimit({ name: 'sign-in', limit: 5, window: '15 m', key: emailKey });
  const signupLimit = rateLimit({ name: 'signup', limit: 5, window: '1 h' });
  const resetLimit = rateLimit({ name: 'reset', limit: 5, window: '15 m', key: emailKey });

  router.post('/signup', signupLimit, controller.signup);
  router.post('/login', signInLimit, controller.login);
  router.post('/logout', controller.logout);
  router.post('/refresh', controller.refresh);
  router.get('/me', authenticate, controller.me);

  router.post('/magic-link', signInLimit, controller.requestMagicLink);
  router.get('/magic-link/verify', controller.verifyMagicLink);
  router.post('/verify-email', controller.verifyEmail);
  router.post('/password/forgot', resetLimit, controller.forgotPassword);
  router.post('/password/reset', resetLimit, controller.resetPassword);

  router.get('/oauth/providers', oauth.providers);
  router.get('/oauth/:provider', oauth.start);
  router.get('/oauth/:provider/callback', oauth.callback);

  return router;
}
