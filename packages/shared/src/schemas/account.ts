import { z } from 'zod';

import { OAUTH_PROVIDERS } from '../enums.js';
import { newPasswordSchema } from './common.js';

function isTimezone(value: string): boolean {
  try {
    new Intl.DateTimeFormat('en', { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

export const notificationPrefsSchema = z.strictObject({
  /** New lessons and changes to courses you are enrolled in. */
  courseUpdates: z.boolean(),
  /** A reminder before a live class you are booked on. */
  liveClasses: z.boolean(),
  /** When an instructor reviews an assignment. */
  assignmentFeedback: z.boolean(),
  /** New courses, offers and the occasional newsletter. */
  productNews: z.boolean(),
});
export type NotificationPrefs = z.infer<typeof notificationPrefsSchema>;

export const DEFAULT_NOTIFICATIONS: NotificationPrefs = {
  courseUpdates: true,
  liveClasses: true,
  assignmentFeedback: true,
  productNews: false,
};

export const updateProfileSchema = z.strictObject({
  name: z.string().trim().min(2, 'Enter your name').max(80, 'Name is too long'),
  /** An empty string clears it. */
  headline: z.string().trim().max(80, 'Keep it under 80 characters').optional(),
  bio: z.string().trim().max(300, 'Keep it under 300 characters').optional(),
  timezone: z
    .string()
    .trim()
    .max(64)
    .refine((value) => value === '' || isTimezone(value), 'Choose a valid time zone')
    .optional(),
});
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

/** Send only what changed. Anything left out keeps its saved value. */
export const updatePreferencesSchema = z.strictObject({
  notifications: notificationPrefsSchema
    .partial()
    .refine((value) => Object.keys(value).length > 0, {
      message: 'Nothing to update',
    }),
});
export type UpdatePreferencesInput = z.infer<typeof updatePreferencesSchema>;

export const changePasswordSchema = z.strictObject({
  /** Required when the account already has a password. */
  currentPassword: z.string().max(128).optional(),
  newPassword: newPasswordSchema,
});
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

export const connectionSchema = z.object({
  provider: z.enum(OAUTH_PROVIDERS),
  /** The handle on the other service, such as a GitHub username. */
  username: z.string().nullable(),
});
export type Connection = z.infer<typeof connectionSchema>;

export const accountSchema = z.object({
  name: z.string(),
  email: z.string(),
  image: z.string().nullable(),
  emailVerified: z.boolean(),
  hasPassword: z.boolean(),
  providers: z.array(z.enum(OAUTH_PROVIDERS)),
  connections: z.array(connectionSchema),
  headline: z.string(),
  bio: z.string(),
  timezone: z.string(),
  notifications: notificationPrefsSchema,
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
