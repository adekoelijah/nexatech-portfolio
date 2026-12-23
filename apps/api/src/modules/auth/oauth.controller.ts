import { timingSafeEqual } from 'node:crypto';

import type { Request, Response } from 'express';
import { z } from 'zod';

import { env } from '../../config/env.js';
import { logger } from '../../config/logger.js';
import { oauthStartQuerySchema } from '@nexatech/shared';
import { AppError } from '../../lib/errors.js';
import { randomToken } from '../../lib/ids.js';
import { findAccessState } from '../users/index.js';
import { signIn } from './auth.controller.js';
import { ACCESS_COOKIE, baseCookie } from './cookies.js';
import {
  authorizationUrl,
  configuredProviders,
  fetchProfile,
  isOAuthProvider,
  linkProvider,
  signInWithProvider,
} from './oauth.service.js';
import { verifyAccessToken } from './session.service.js';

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

/** Public: which sign-in providers are set up. Never exposes credentials. */
export function providers(_req: Request, res: Response): void {
  res.setHeader('Cache-Control', 'public, max-age=60');
  res.json({ ok: true, data: configuredProviders() });
}

function sameSecret(a: string | undefined, b: string): boolean {
  if (!a) return false;
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

/** Only a path on this site. Anything else could turn the sign-in into an open redirect. */
function safePath(value: string | undefined): string | undefined {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.includes('\\')) {
    return undefined;
  }
  // Control characters could split the redirect header.
  return [...value].some((char) => char.charCodeAt(0) < 32) ? undefined : value;
}

/** Only the two settings pages are valid places to return to after connecting an account. */
function settingsPath(value: string | undefined): string {
  const path = safePath(value)?.replace(/\/$/, '');
  return path === '/settings' || path === '/instructor/settings' ? path : '/settings';
}

/** The signed-in user behind this request's access cookie, if any. */
async function signedInUserId(req: Request): Promise<string | null> {
  const token: unknown = req.cookies?.[ACCESS_COOKIE];
  const claims = typeof token === 'string' ? await verifyAccessToken(token) : null;
  return claims && (await findAccessState(claims.id)) ? claims.id : null;
}

/** Sends the browser to the provider. A random state and PKCE verifier live in a short cookie. */
export async function start(req: Request, res: Response): Promise<void> {
  const name = provider(req);
  const { intent, next } = oauthStartQuerySchema
    .catch({ intent: 'learn' as const })
    .parse(req.query);
  const state = randomToken();
  const verifier = randomToken();

  // Connecting an account only makes sense for someone who is signed in.
  if (intent === 'link' && !(await signedInUserId(req))) {
    res.redirect(toWeb(`/login?next=${encodeURIComponent(settingsPath(next))}`));
    return;
  }

  let url: string;
  try {
    url = authorizationUrl(name, state, verifier);
  } catch (error) {
    // This is a browser navigation, so a missing provider is shown back on a page.
    if (error instanceof AppError && error.code === 'NOT_CONFIGURED') {
      res.redirect(
        toWeb(
          intent === 'link'
            ? `${settingsPath(next)}?error=oauth_not_configured#accounts`
            : '/login?error=oauth_not_configured',
        ),
      );
      return;
    }
    throw error;
  }

  const target = Buffer.from(safePath(next) ?? '').toString('base64url');
  res.cookie(FLOW_COOKIE, `${name}.${state}.${verifier}.${intent}.${target}`, {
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

  const [flowProvider, state, verifier, intent, encodedNext] =
    typeof cookie === 'string' ? cookie.split('.') : [];
  const linking = intent === 'link';
  const back = settingsPath(Buffer.from(encodedNext ?? '', 'base64url').toString());

  try {
    const query = callbackQuery.parse(req.query);
    if (query.error) {
      res.redirect(toWeb(linking ? `${back}?error=oauth#accounts` : '/login?error=oauth'));
      return;
    }

    if (
      !query.code ||
      !query.state ||
      flowProvider !== name ||
      !sameSecret(state, query.state) ||
      !verifier
    ) {
      throw new AppError(400, 'VALIDATION_ERROR', 'The sign-in request has expired. Try again.');
    }

    if (linking) {
      const userId = await signedInUserId(req);
      if (!userId) {
        res.redirect(toWeb(`/login?next=${encodeURIComponent(back)}`));
        return;
      }
      await linkProvider(userId, name, await fetchProfile(name, query.code, verifier));
      res.redirect(toWeb(`${back}?connected=${name}#accounts`));
      return;
    }

    const profile = await fetchProfile(name, query.code, verifier);
    await signIn(req, res, await signInWithProvider(name, profile));
    const next =
      safePath(Buffer.from(encodedNext ?? '', 'base64url').toString()) ??
      (intent === 'teach' ? '/teach' : undefined);
    res.redirect(
      toWeb(next ? `/auth/callback?next=${encodeURIComponent(next)}` : '/auth/callback'),
    );
  } catch (error) {
    logger.warn({ err: error, provider: name }, 'OAuth sign-in failed');
    if (linking) {
      const taken = error instanceof AppError && error.code === 'CONFLICT';
      res.redirect(toWeb(`${back}?error=${taken ? 'oauth_taken' : 'oauth'}#accounts`));
      return;
    }
    const unverified = error instanceof AppError && Boolean(error.fields?.email);
    res.redirect(toWeb(unverified ? '/login?error=oauth_email' : '/login?error=oauth'));
  }
}
