import type { RequestHandler } from 'express';

import { AppError } from '../lib/errors.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
/** Called by providers, which authenticate with signatures instead of cookies. */
const EXEMPT_PREFIXES = ['/v1/webhooks/', '/v1/inngest'];

/**
 * A custom header cannot be sent cross-origin without a CORS preflight, which only
 * WEB_ORIGIN passes. Together with SameSite=Lax cookies this blocks CSRF.
 */
export const requireCsrfHeader: RequestHandler = (req, _res, next) => {
  if (SAFE_METHODS.has(req.method) || EXEMPT_PREFIXES.some((p) => req.path.startsWith(p))) {
    next();
    return;
  }
  if (req.get('x-requested-with') !== 'nexatech') {
    throw new AppError(403, 'CSRF_HEADER_MISSING', 'Missing X-Requested-With header');
  }
  next();
};
