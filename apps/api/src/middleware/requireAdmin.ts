import type { RequestHandler } from 'express';

import { AppError, forbidden } from '../lib/errors.js';
import { ADMIN_COOKIE, findAdminSession, mfaState } from '../modules/auth/index.js';
import { currentUser } from './authenticate.js';

/** Strictly administrators. Mount after `authenticate`. */
export const requireAdminRole: RequestHandler = (req, _res, next) => {
  if (currentUser(req).role !== 'ADMIN') throw forbidden();
  next();
};

/** Also requires a live second-factor session on this device. */
export const requireAdminSession: RequestHandler = async (req, res, next) => {
  const user = currentUser(req);
  const token: unknown = req.cookies?.[ADMIN_COOKIE];
  const session =
    typeof token === 'string'
      ? await findAdminSession(token, user.id, req.get('user-agent')?.slice(0, 300) ?? '')
      : null;
  if (!session) {
    const { enrolled } = await mfaState(user.id);
    throw enrolled
      ? new AppError(403, 'MFA_REQUIRED', 'Enter your sign-in code to continue')
      : new AppError(403, 'MFA_SETUP_REQUIRED', 'Set up two-step sign-in to continue');
  }
  res.locals.adminSession = session;
  next();
};

/** For actions that move money or change what someone can do. */
export const requireFreshCode: RequestHandler = (_req, res, next) => {
  if (!res.locals.adminSession?.freshCode) {
    throw new AppError(403, 'STEP_UP_REQUIRED', 'Confirm this action with a new sign-in code');
  }
  next();
};

export function adminSessionId(res: { locals: Record<string, unknown> }): string {
  return (res.locals.adminSession as { id: string }).id;
}
