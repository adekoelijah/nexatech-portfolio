import type { CookieOptions, Response } from 'express';

import { env, isProduction } from '../../config/env.js';
import { ACCESS_TTL_SECONDS, REFRESH_TTL_SECONDS, type SessionTokens } from './session.service.js';

export const ACCESS_COOKIE = 'nt_access';
export const REFRESH_COOKIE = 'nt_refresh';
export const ADMIN_COOKIE = 'nt_admin';

// Browsers handle `Domain=localhost` unreliably, so it is left off locally.
const domain = env.COOKIE_DOMAIN === 'localhost' ? undefined : env.COOKIE_DOMAIN;

export const baseCookie: CookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: 'lax',
  path: '/',
  ...(domain && { domain }),
};

const adminCookie: CookieOptions = { ...baseCookie, sameSite: 'strict' };

/** No expiry, so it goes when the browser closes. The server enforces the real limits. */
export function setAdminCookie(res: Response, token: string): void {
  res.cookie(ADMIN_COOKIE, token, adminCookie);
}

/** Without persistent the cookies have no expiry, so the browser drops them when it closes. */
export function setSessionCookies(res: Response, tokens: SessionTokens, persistent = true): void {
  res.cookie(ACCESS_COOKIE, tokens.accessToken, {
    ...baseCookie,
    ...(persistent && { maxAge: ACCESS_TTL_SECONDS * 1000 }),
  });
  res.cookie(REFRESH_COOKIE, tokens.refreshToken, {
    ...baseCookie,
    ...(persistent && { maxAge: REFRESH_TTL_SECONDS * 1000 }),
  });
}

export function clearSessionCookies(res: Response): void {
  res.clearCookie(ACCESS_COOKIE, baseCookie);
  res.clearCookie(REFRESH_COOKIE, baseCookie);
  res.clearCookie(ADMIN_COOKIE, adminCookie);
}
