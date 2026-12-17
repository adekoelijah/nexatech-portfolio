import { createHash } from 'node:crypto';

import { OAUTH_PROVIDERS, type OAuthProvider } from '@nexatech/shared';
import { z } from 'zod';

import { env } from '../../config/env.js';
import { AppError, notConfigured } from '../../lib/errors.js';
import {
  addOAuthAccount,
  claimVerifiedEmail,
  createUser,
  findActiveByEmail,
  findByOAuth,
  type UserSummary,
} from '../users/index.js';
import { endAllSessions } from './session.service.js';

const TIMEOUT_MS = 10_000;

export function isOAuthProvider(value: string): value is OAuthProvider {
  return (OAUTH_PROVIDERS as readonly string[]).includes(value);
}

interface ProviderConfig {
  label: string;
  authorizeUrl: string;
  tokenUrl: string;
  scope: string;
  credentials: () => { id: string; secret: string } | null;
}

const PROVIDERS: Record<OAuthProvider, ProviderConfig> = {
  google: {
    label: 'Google sign-in',
    authorizeUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenUrl: 'https://oauth2.googleapis.com/token',
    scope: 'openid email profile',
    credentials: () =>
      env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
        ? { id: env.GOOGLE_CLIENT_ID, secret: env.GOOGLE_CLIENT_SECRET }
        : null,
  },
  github: {
    label: 'GitHub sign-in',
    authorizeUrl: 'https://github.com/login/oauth/authorize',
    tokenUrl: 'https://github.com/login/oauth/access_token',
    scope: 'read:user user:email',
    credentials: () =>
      env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET
        ? { id: env.GITHUB_CLIENT_ID, secret: env.GITHUB_CLIENT_SECRET }
        : null,
  },
};

export interface OAuthProfile {
  providerId: string;
  email: string;
  emailVerified: boolean;
  name: string;
  image?: string;
}

const redirectUri = (provider: OAuthProvider) =>
  `${env.API_URL.replace(/\/$/, '')}/v1/auth/oauth/${provider}/callback`;

function credentials(provider: OAuthProvider) {
  const found = PROVIDERS[provider].credentials();
  if (!found) throw notConfigured(PROVIDERS[provider].label);
  return found;
}

/** Where to send the browser. `verifier` is the PKCE secret, which only Google needs. */
export function authorizationUrl(provider: OAuthProvider, state: string, verifier: string): string {
  const { id } = credentials(provider);
  const url = new URL(PROVIDERS[provider].authorizeUrl);
  url.searchParams.set('client_id', id);
  url.searchParams.set('redirect_uri', redirectUri(provider));
  url.searchParams.set('scope', PROVIDERS[provider].scope);
  url.searchParams.set('state', state);
  if (provider === 'google') {
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('code_challenge_method', 'S256');
    url.searchParams.set(
      'code_challenge',
      createHash('sha256').update(verifier).digest('base64url'),
    );
    url.searchParams.set('prompt', 'select_account');
  }
  return url.toString();
}

async function getJson(url: string, init: RequestInit): Promise<unknown> {
  const response = await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok)
    throw new AppError(502, 'INTERNAL_ERROR', 'The sign-in provider rejected the request');
  return response.json();
}

const tokenSchema = z.object({ access_token: z.string().min(1) });

async function exchangeCode(provider: OAuthProvider, code: string, verifier: string) {
  const { id, secret } = credentials(provider);
  const body = new URLSearchParams({
    client_id: id,
    client_secret: secret,
    code,
    redirect_uri: redirectUri(provider),
    ...(provider === 'google' && { grant_type: 'authorization_code', code_verifier: verifier }),
  });
  const json = await getJson(PROVIDERS[provider].tokenUrl, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  return tokenSchema.parse(json).access_token;
}

const googleSchema = z.object({
  sub: z.string(),
  email: z.email(),
  email_verified: z.boolean().optional(),
  name: z.string().optional(),
  picture: z.url().optional(),
});

const githubUserSchema = z.object({
  id: z.number(),
  login: z.string(),
  name: z.string().nullable().optional(),
  avatar_url: z.url().optional(),
});

const githubEmailsSchema = z.array(
  z.object({ email: z.email(), primary: z.boolean(), verified: z.boolean() }),
);

async function googleProfile(token: string): Promise<OAuthProfile> {
  const data = googleSchema.parse(
    await getJson('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: `Bearer ${token}` },
    }),
  );
  return {
    providerId: data.sub,
    email: data.email.toLowerCase(),
    emailVerified: data.email_verified === true,
    name: (data.name?.trim() || data.email.split('@')[0]) ?? 'Learner',
    image: data.picture,
  };
}

async function githubProfile(token: string): Promise<OAuthProfile> {
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'User-Agent': 'nexatech-api',
  };
  const user = githubUserSchema.parse(await getJson('https://api.github.com/user', { headers }));
  const emails = githubEmailsSchema.parse(
    await getJson('https://api.github.com/user/emails', { headers }),
  );
  // Only the primary, verified address counts as proof of ownership.
  const primary = emails.find((item) => item.primary && item.verified);
  if (!primary) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Verify your GitHub email address and try again', {
      email: 'No verified email',
    });
  }
  return {
    providerId: String(user.id),
    email: primary.email.toLowerCase(),
    emailVerified: true,
    name: user.name?.trim() || user.login,
    image: user.avatar_url,
  };
}

export async function fetchProfile(
  provider: OAuthProvider,
  code: string,
  verifier: string,
): Promise<OAuthProfile> {
  const token = await exchangeCode(provider, code, verifier);
  return provider === 'google' ? googleProfile(token) : githubProfile(token);
}

/**
 * Signs in the account linked to this provider identity, links it to an existing account with
 * the same verified email, or creates a new learner. An unverified email is never trusted,
 * because that would let someone take over an account by claiming its address.
 */
export async function signInWithProvider(
  provider: OAuthProvider,
  profile: OAuthProfile,
): Promise<UserSummary> {
  const linked = await findByOAuth(provider, profile.providerId);
  if (linked) return linked;

  if (!profile.emailVerified) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'The provider has not verified this email address',
      {
        email: 'Email not verified',
      },
    );
  }

  const existing = await findActiveByEmail(profile.email);
  if (existing) {
    // The provider proves ownership of the address: drop any password set before that proof.
    if (await claimVerifiedEmail(existing._id.toString(), { removePassword: true })) {
      await endAllSessions(existing._id.toString());
    }
    await addOAuthAccount(existing._id.toString(), { provider, providerId: profile.providerId });
    return existing;
  }

  return createUser({
    name: profile.name.slice(0, 80),
    email: profile.email,
    emailVerifiedAt: new Date(),
    image: profile.image,
    oauth: [{ provider, providerId: profile.providerId }],
  });
}
