import type { Request, RequestHandler } from 'express';

import { unauthenticated } from '../lib/errors.js';
import { ACCESS_COOKIE, verifyAccessToken } from '../modules/auth/index.js';

/** Reads the access cookie and attaches `req.user`. */
export const authenticate: RequestHandler = async (req, _res, next) => {
  const token: unknown = req.cookies?.[ACCESS_COOKIE];
  const user = typeof token === 'string' ? await verifyAccessToken(token) : null;
  if (!user) throw unauthenticated();
  req.user = user;
  next();
};

/** For handlers mounted behind `authenticate`. */
export function currentUser(req: Request) {
  if (!req.user) throw unauthenticated();
  return req.user;
}
