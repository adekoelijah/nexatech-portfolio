import {
  emailOnlySchema,
  loginSchema,
  resetPasswordSchema,
  signupSchema,
  tokenOnlySchema,
} from '@nexatech/shared';
import type { Request, Response } from 'express';

import { env } from '../../config/env.js';
import { AppError, unauthenticated } from '../../lib/errors.js';
import { sendData } from '../../lib/http.js';
import { currentUser } from '../../middleware/authenticate.js';
import { validate } from '../../middleware/validate.js';
import { findActiveById, toMe, type UserSummary } from '../users/index.js';
import * as auth from './auth.service.js';
import { revokeAdminToken } from './adminSecurity.service.js';
import { ADMIN_COOKIE, clearSessionCookies, REFRESH_COOKIE, setSessionCookies } from './cookies.js';
import { endSession, rotateSession, startSession, type SessionMeta } from './session.service.js';

export function sessionMeta(req: Request): SessionMeta {
  return { userAgent: req.get('user-agent')?.slice(0, 300), ip: req.ip };
}

function refreshCookie(req: Request): string | null {
  const token: unknown = req.cookies?.[REFRESH_COOKIE];
  return typeof token === 'string' ? token : null;
}

export async function signIn(
  req: Request,
  res: Response,
  user: UserSummary,
  persistent = true,
): Promise<void> {
  setSessionCookies(res, await startSession(user, sessionMeta(req), persistent), persistent);
}

export async function signup(req: Request, res: Response): Promise<void> {
  const user = await auth.signup(validate(signupSchema, req.body));
  await signIn(req, res, user);
  sendData(res, toMe(user), 201);
}

export async function login(req: Request, res: Response): Promise<void> {
  const input = validate(loginSchema, req.body);
  const user = await auth.login(input);
  await signIn(req, res, user, input.remember);
  sendData(res, toMe(user));
}

export async function logout(req: Request, res: Response): Promise<void> {
  const token = refreshCookie(req);
  if (token) await endSession(token);
  const admin: unknown = req.cookies?.[ADMIN_COOKIE];
  if (typeof admin === 'string') await revokeAdminToken(admin);
  clearSessionCookies(res);
  sendData(res, null);
}

export async function refresh(req: Request, res: Response): Promise<void> {
  const token = refreshCookie(req);
  if (!token) throw unauthenticated();

  const result = await rotateSession(token, sessionMeta(req));
  if (result.status !== 'rotated') {
    // After a race the browser already holds newer cookies, which must be kept.
    if (result.status === 'invalid') clearSessionCookies(res);
    throw unauthenticated('Your session has ended. Sign in again.');
  }
  setSessionCookies(res, result.tokens, result.persistent);
  sendData(res, toMe(result.user));
}

export async function me(req: Request, res: Response): Promise<void> {
  const user = await findActiveById(currentUser(req).id);
  if (!user) throw unauthenticated();
  sendData(res, toMe(user));
}

export async function requestMagicLink(req: Request, res: Response): Promise<void> {
  const { email } = validate(emailOnlySchema, req.body);
  await auth.requestMagicLink(email);
  sendData(res, null);
}

/** Opened from an email, so it answers with redirects instead of JSON. */
export async function verifyMagicLink(req: Request, res: Response): Promise<void> {
  try {
    const { token } = validate(tokenOnlySchema, req.query);
    await signIn(req, res, await auth.signInWithMagicLink(token));
  } catch (error) {
    if (!(error instanceof AppError)) throw error;
    res.redirect(new URL('/login?error=invalid_link', env.WEB_ORIGIN).toString());
    return;
  }
  res.redirect(new URL('/auth/callback', env.WEB_ORIGIN).toString());
}

export async function verifyEmail(req: Request, res: Response): Promise<void> {
  await auth.verifyEmail(validate(tokenOnlySchema, req.body).token);
  sendData(res, null);
}

export async function forgotPassword(req: Request, res: Response): Promise<void> {
  await auth.requestPasswordReset(validate(emailOnlySchema, req.body).email);
  sendData(res, null);
}

export async function resetPassword(req: Request, res: Response): Promise<void> {
  await auth.resetPassword(validate(resetPasswordSchema, req.body));
  clearSessionCookies(res);
  sendData(res, null);
}
