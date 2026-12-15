import { createHmac, randomBytes } from 'node:crypto';

import { env } from '../config/env.js';

export function randomToken(): string {
  return randomBytes(32).toString('base64url');
}

/** Tokens are only ever stored as keyed hashes, so a database leak does not expose them. */
export function hashToken(token: string): string {
  return createHmac('sha256', env.REFRESH_TOKEN_PEPPER).update(token).digest('hex');
}
