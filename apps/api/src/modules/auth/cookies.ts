import type { CookieOptions, Response } from 'express';

import { env, isProduction } from '../../config/env.js';
import { ACCESS_TTL_SECONDS, REFRESH_TTL_SECONDS, type SessionTokens } from './session.service.js';

export const ACCESS_COOKIE = 'nt_access';
export const REFRESH_COOKIE = 'nt_refresh';

// Browsers handle `Domain=localhost` unreliably, so it is left off locally.
const domain = env.COOKIE_DOMAIN === 'localhost' ? undefined : env.COOKIE_DOMAIN;

export const baseCookie: CookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: 'lax',
  path: '/',
  ...(domain && { domain }),
};

export function setSessionCookies(res: Response, tokens: SessionTokens): void {
  res.cookie(ACCESS_COOKIE, tokens.accessToken, {
    ...baseCookie,
    maxAge: ACCESS_TTL_SECONDS * 1000,
  });
  res.cookie(REFRESH_COOKIE, tokens.refreshToken, {
    ...baseCookie,
    maxAge: REFRESH_TTL_SECONDS * 1000,
  });
}

export function clearSessionCookies(res: Response): void {
  res.clearCookie(ACCESS_COOKIE, baseCookie);
  res.clearCookie(REFRESH_COOKIE, baseCookie);
}
