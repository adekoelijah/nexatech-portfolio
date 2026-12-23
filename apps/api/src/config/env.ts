import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { z } from 'zod';

const envFile = fileURLToPath(new URL('../../.env', import.meta.url));
if (process.env.NODE_ENV !== 'test' && existsSync(envFile)) {
  process.loadEnvFile(envFile);
}

const secret = z.string().min(32, 'must be at least 32 characters');
const optional = z.string().min(1).optional();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  API_URL: z.url().default('http://localhost:4000'),
  WEB_ORIGIN: z.url(),
  COOKIE_DOMAIN: optional,
  MONGODB_URI: z.string().startsWith('mongodb'),
  JWT_ACCESS_SECRET: secret,
  REFRESH_TOKEN_PEPPER: secret,
  ADMIN_EMAIL: z.email().optional(),
  // Instructor payout subaccounts and refunds. Without it, approvals skip the subaccount.
  PAYSTACK_SECRET_KEY: optional,
  // Lets learners start paid courses without paying, for testing or a free beta. Keep it off once
  // payments are live: it removes the payment step.
  ENROLLMENT_WITHOUT_PAYMENT: z
    .enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),
  PLATFORM_COMMISSION_BPS: z.coerce.number().int().min(0).max(10_000).default(2000),
  GOOGLE_CLIENT_ID: optional,
  GOOGLE_CLIENT_SECRET: optional,
  GITHUB_CLIENT_ID: optional,
  GITHUB_CLIENT_SECRET: optional,
  RESEND_API_KEY: optional,
  EMAIL_FROM: z.string().default('NexaTech Institute <hello@example.com>'),
  UPSTASH_REDIS_REST_URL: z.url().optional(),
  UPSTASH_REDIS_REST_TOKEN: optional,
  // Live classes. Without these the classroom says it is not available.
  LIVEKIT_URL: z.url().optional(),
  LIVEKIT_API_KEY: optional,
  LIVEKIT_API_SECRET: optional,
  // Class recordings are written to Cloudflare R2. Without these, recording is switched off.
  R2_ACCOUNT_ID: optional,
  R2_ACCESS_KEY_ID: optional,
  R2_SECRET_ACCESS_KEY: optional,
  R2_BUCKET: optional,
  R2_PUBLIC_URL: z.url().optional(),
  // Lesson videos are streamed from Bunny with signed links. Without these, no video plays.
  BUNNY_STREAM_HOST: optional,
  BUNNY_STREAM_TOKEN_KEY: optional,
});

export type Env = z.infer<typeof envSchema>;

export function parseEnv(source: NodeJS.ProcessEnv): Env {
  // An empty value in a .env file means "not set".
  const cleaned = Object.fromEntries(Object.entries(source).filter(([, value]) => value !== ''));
  const result = envSchema.safeParse(cleaned);
  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `  ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid environment variables:\n${problems}`);
  }
  return result.data;
}

export const env = parseEnv(process.env);
export const isProduction = env.NODE_ENV === 'production';
