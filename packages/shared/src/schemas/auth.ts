import { z } from 'zod';

import { OAUTH_PROVIDERS, SIGNUP_INTENTS } from '../enums.js';
import { emailSchema, newPasswordSchema } from './common.js';

const tokenSchema = z.string().min(20, 'Invalid token').max(200, 'Invalid token');

export const signupSchema = z.strictObject({
  name: z.string().trim().min(2, 'Enter your name').max(80, 'Name is too long'),
  email: emailSchema,
  password: newPasswordSchema,
  intent: z.enum(SIGNUP_INTENTS),
});
export type SignupInput = z.infer<typeof signupSchema>;

export const loginSchema = z.strictObject({
  email: emailSchema,
  password: z.string().min(1, 'Enter your password').max(128),
  /** Keep the session after the browser closes. Off by default. */
  remember: z.boolean().default(false),
});
export type LoginInput = z.infer<typeof loginSchema>;

/** Used by both "email me a sign-in link" and "forgot password". */
export const emailOnlySchema = z.strictObject({ email: emailSchema });
export type EmailOnlyInput = z.infer<typeof emailOnlySchema>;

export const tokenOnlySchema = z.strictObject({ token: tokenSchema });
export type TokenOnlyInput = z.infer<typeof tokenOnlySchema>;

export const resetPasswordSchema = z.strictObject({
  token: tokenSchema,
  password: newPasswordSchema,
});
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

export const oauthProviderParamsSchema = z.strictObject({ provider: z.enum(OAUTH_PROVIDERS) });

export const oauthStartQuerySchema = z.strictObject({
  /** `link` adds the provider to the signed-in account instead of signing in. */
  intent: z.enum([...SIGNUP_INTENTS, 'link']).default('learn'),
  /** Where to land afterwards. Must be a path on this site. */
  next: z.string().max(200).optional(),
});
