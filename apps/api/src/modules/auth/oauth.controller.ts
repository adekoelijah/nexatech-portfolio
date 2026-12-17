import type { Request, Response } from 'express';
import { z } from 'zod';

import { env } from '../../config/env.js';
import { logger } from '../../config/logger.js';
import { oauthStartQuerySchema } from '@nexatech/shared';
import { AppError } from '../../lib/errors.js';
import { randomToken } from '../../lib/ids.js';
import { signIn } from './auth.controller.js';
import { baseCookie } from './cookies.js';
import {
  authorizationUrl,
  fetchProfile,
  isOAuthProvider,
  signInWithProvider,
} from './oauth.service.js';

const FLOW_COOKIE = 'nt_oauth';
const FLOW_PATH = '/v1/auth/oauth';
const FLOW_TTL_MS = 10 * 60 * 1000;

const callbackQuery = z.object({
  code: z.string().min(1).max(2048).optional(),
  state: z.string().min(1).max(256).optional(),
  error: z.string().max(100).optional(),
});

const toWeb = (path: string) => new URL(path, env.WEB_ORIGIN).toString();

function provider(req: Request) {
  const name = String(req.params.provider);
  if (!isOAuthProvider(name)) throw new AppError(404, 'NOT_FOUND', 'Unknown sign-in provider');
  return name;
}

/** Sends the browser to the provider. A random state and PKCE verifier live in a short cookie. */
export function start(req: Request, res: Response): void {
  const name = provider(req);
  const { intent } = oauthStartQuerySchema.catch({ intent: 'learn' as const }).parse(req.query);
  const state = randomToken();
  const verifier = randomToken();

  let url: string;
  try {
    url = authorizationUrl(name, state, verifier);
  } catch (error) {
    // This is a browser navigation, so a missing provider is shown on the login page.
    if (error instanceof AppError && error.code === 'NOT_CONFIGURED') {
      res.redirect(toWeb('/login?error=oauth_not_configured'));
      return;
    }
    throw error;
  }

  res.cookie(FLOW_COOKIE, `${name}.${state}.${verifier}.${intent}`, {
    ...baseCookie,
    path: FLOW_PATH,
    maxAge: FLOW_TTL_MS,
  });
  res.redirect(url);
}

/** Opened by the provider, so every outcome is a redirect back to the web app. */
export async function callback(req: Request, res: Response): Promise<void> {
  const name = provider(req);
  const cookie: unknown = req.cookies?.[FLOW_COOKIE];
  res.clearCookie(FLOW_COOKIE, { ...baseCookie, path: FLOW_PATH });

  try {
    const query = callbackQuery.parse(req.query);
    if (query.error) {
      res.redirect(toWeb('/login?error=oauth'));
      return;
    }

    const [flowProvider, state, verifier, intent] =
      typeof cookie === 'string' ? cookie.split('.') : [];
    if (
      !query.code ||
      !query.state ||
      flowProvider !== name ||
      state !== query.state ||
      !verifier
    ) {
      throw new AppError(400, 'VALIDATION_ERROR', 'The sign-in request has expired. Try again.');
    }

    const profile = await fetchProfile(name, query.code, verifier);
    await signIn(req, res, await signInWithProvider(name, profile));
    res.redirect(toWeb(intent === 'teach' ? '/auth/callback?next=/teach' : '/auth/callback'));
  } catch (error) {
    logger.warn({ err: error, provider: name }, 'OAuth sign-in failed');
    const unverified = error instanceof AppError && Boolean(error.fields?.email);
    res.redirect(toWeb(unverified ? '/login?error=oauth_email' : '/login?error=oauth'));
  }
}
