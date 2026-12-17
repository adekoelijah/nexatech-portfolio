import { Router, type Request } from 'express';

import { authenticate } from '../../middleware/authenticate.js';
import { rateLimit } from '../../middleware/rateLimit.js';
import {
  requireAdminRole,
  requireAdminSession,
  requireFreshCode,
} from '../../middleware/requireAdmin.js';
import * as c from './admin.controller.js';

export function createAdminRouter(): Router {
  const router = Router();
  const byAdmin = (req: Request) => req.user?.id ?? '';
  const codes = rateLimit({ name: 'admin-code', limit: 10, window: '15 m', key: byAdmin });
  const write = rateLimit({ name: 'admin-write', limit: 60, window: '1 m', key: byAdmin });

  // Nothing here may be kept by a browser or a proxy.
  router.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  router.use(authenticate, requireAdminRole);

  // Reachable with a password alone: this is how the second factor is set up and entered.
  router.get('/security/status', c.securityStatus);
  router.post('/security/enrol', codes, c.enrol);
  router.post('/security/confirm', codes, c.confirm);
  router.post('/security/verify', codes, c.verify);

  router.use(requireAdminSession);
  router.post('/security/step-up', codes, c.confirmAction);
  router.get('/security/sessions', c.sessions);
  router.delete('/security/sessions/:id', write, c.endSession);
  router.post('/security/recovery-codes', write, requireFreshCode, c.newRecoveryCodes);

  router.get('/overview', c.overview);
  router.get('/audit', c.auditLog);

  router.get('/applications', c.applications);
  router.post('/applications/:id/approve', write, requireFreshCode, c.approveApplication);
  router.post('/applications/:id/decline', write, c.declineApplication);

  router.get('/courses', c.courses);
  router.post('/courses/:id/publish', write, requireFreshCode, c.publishCourse);
  router.post('/courses/:id/return', write, c.returnCourse);

  router.get('/users', c.users);
  router.post('/users/:id/suspend', write, requireFreshCode, c.suspend);
  router.post('/users/:id/reinstate', write, requireFreshCode, c.reinstate);

  router.get('/payments', c.payments);
  router.get('/sellable-courses', c.sellableCourses);
  router.post('/payments/manual', write, requireFreshCode, c.recordPayment);
  router.post('/payments/:id/refund', write, requireFreshCode, c.refundPayment);

  return router;
}
