import { z } from 'zod';

import { OAUTH_PROVIDERS } from '../enums.js';
import { newPasswordSchema } from './common.js';

export const updateProfileSchema = z.strictObject({
  name: z.string().trim().min(2, 'Enter your name').max(80, 'Name is too long'),
});
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

export const changePasswordSchema = z.strictObject({
  /** Required when the account already has a password. */
  currentPassword: z.string().max(128).optional(),
  newPassword: newPasswordSchema,
});
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

export const accountSchema = z.object({
  name: z.string(),
  email: z.string(),
  emailVerified: z.boolean(),
  hasPassword: z.boolean(),
  providers: z.array(z.enum(OAUTH_PROVIDERS)),
  sessions: z.array(
    z.object({
      id: z.string(),
      device: z.string(),
      lastActiveAt: z.iso.datetime(),
      current: z.boolean(),
    }),
  ),
});
export type Account = z.infer<typeof accountSchema>;
