import type { Role } from '@nexatech/shared';
import type { RequestHandler } from 'express';

import { forbidden } from '../lib/errors.js';
import { currentUser } from './authenticate.js';

/** Mount after `authenticate`. Admins pass every role check. */
export function requireRole(role: Exclude<Role, 'LEARNER'>): RequestHandler {
  return (req, _res, next) => {
    const user = currentUser(req);
    if (user.role !== role && user.role !== 'ADMIN') throw forbidden();
    next();
  };
}
