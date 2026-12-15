import { Ratelimit, type Duration } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';
import type { Request, RequestHandler } from 'express';

import { env, isProduction } from '../config/env.js';
import { AppError, notConfigured } from '../lib/errors.js';

const redis =
  env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN
    ? new Redis({ url: env.UPSTASH_REDIS_REST_URL, token: env.UPSTASH_REDIS_REST_TOKEN })
    : null;

interface RateLimitOptions {
  name: string;
  limit: number;
  window: Duration;
  /** Extra key part, such as the email address being signed in to. */
  key?: (req: Request) => string;
}

export function rateLimit({ name, limit, window, key }: RateLimitOptions): RequestHandler {
  const limiter = redis
    ? new Ratelimit({
        redis,
        prefix: `nexatech:${name}`,
        limiter: Ratelimit.slidingWindow(limit, window),
      })
    : null;

  return async (req, res, next) => {
    if (!limiter) {
      // Optional in development, required in production.
      if (isProduction) throw notConfigured('Rate limiting');
      next();
      return;
    }
    const identifier = [req.ip ?? 'unknown', key?.(req)].filter(Boolean).join(':');
    const { success, reset } = await limiter.limit(identifier);
    if (!success) {
      res.set('Retry-After', String(Math.max(1, Math.ceil((reset - Date.now()) / 1000))));
      throw new AppError(429, 'RATE_LIMITED', 'Too many attempts. Please wait and try again.');
    }
    next();
  };
}

/** Rate-limit key part for requests identified by an email address in the body. */
export function emailKey(req: Request): string {
  const email: unknown = req.body?.email;
  return typeof email === 'string' ? email.trim().toLowerCase().slice(0, 254) : '';
}
