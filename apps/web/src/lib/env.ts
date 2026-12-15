import { z } from 'zod';

const url = z.url().transform((value) => value.replace(/\/$/, ''));

const envSchema = z.object({
  NEXT_PUBLIC_SITE_URL: url.default('http://localhost:3000'),
  NEXT_PUBLIC_API_URL: url.default('http://localhost:4000/v1'),
  API_INTERNAL_URL: url.optional(),
});

// Referenced one by one so Next.js can inline the public values into the browser bundle.
const parsed = envSchema.parse({
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL || undefined,
  NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || undefined,
  API_INTERNAL_URL: process.env.API_INTERNAL_URL || undefined,
});

export const env = {
  siteUrl: parsed.NEXT_PUBLIC_SITE_URL,
  apiUrl: parsed.NEXT_PUBLIC_API_URL,
  apiInternalUrl: parsed.API_INTERNAL_URL ?? parsed.NEXT_PUBLIC_API_URL,
};
