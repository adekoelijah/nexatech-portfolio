import type { Request, RequestHandler } from 'express';

import { unauthenticated } from '../lib/errors.js';
import { ACCESS_COOKIE, verifyAccessToken } from '../modules/auth/index.js';
import { findAccessState } from '../modules/users/index.js';

/**
 * Reads the access cookie and attaches `req.user`. The role comes from the database, so a
 * suspension or a role change takes effect on the very next request.
 */
export const authenticate: RequestHandler = async (req, _res, next) => {
  const token: unknown = req.cookies?.[ACCESS_COOKIE];
  const claims = typeof token === 'string' ? await verifyAccessToken(token) : null;
  const state = claims && (await findAccessState(claims.id));
  if (!claims || !state) throw unauthenticated();
  req.user = { id: claims.id, role: state.role };
  next();
};

/** For handlers mounted behind `authenticate`. */
export function currentUser(req: Request) {
  if (!req.user) throw unauthenticated();
  return req.user;
}
