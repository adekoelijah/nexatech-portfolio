import { DEFAULT_NOTIFICATIONS, OAUTH_PROVIDERS, ROLES } from '@nexatech/shared';
import { model, Schema, type InferSchemaType } from 'mongoose';

import { schemaOptions } from '../../lib/schema.js';

export const MAX_OAUTH_ACCOUNTS = 2;

const oauthAccountSchema = new Schema(
  {
    provider: { type: String, enum: OAUTH_PROVIDERS, required: true },
    providerId: { type: String, required: true },
    /** The handle on the provider, for display only. Never used to find an account. */
    username: { type: String, maxlength: 100 },
    linkedAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const notificationsSchema = new Schema(
  {
    courseUpdates: { type: Boolean, default: DEFAULT_NOTIFICATIONS.courseUpdates },
    liveClasses: { type: Boolean, default: DEFAULT_NOTIFICATIONS.liveClasses },
    assignmentFeedback: { type: Boolean, default: DEFAULT_NOTIFICATIONS.assignmentFeedback },
    productNews: { type: Boolean, default: DEFAULT_NOTIFICATIONS.productNews },
  },
  { _id: false },
);

const instructorProfileSchema = new Schema(
  {
    headline: { type: String, required: true, trim: true },
    bio: { type: String, required: true },
    paystackSubaccount: String,
    stripeAccountId: String,
    commissionBps: { type: Number, min: 0, max: 10_000, required: true },
    approvedAt: { type: Date, required: true },
  },
  { _id: false },
);

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, lowercase: true, trim: true },
    emailVerifiedAt: Date,
    passwordHash: { type: String, select: false },
    image: String,
    role: { type: String, enum: ROLES, required: true, default: 'LEARNER' },
    publicSlug: String,
    oauth: {
      type: [oauthAccountSchema],
      default: [],
      validate: {
        validator: (accounts: unknown[]) => accounts.length <= MAX_OAUTH_ACCOUNTS,
        message: 'Too many linked accounts',
      },
    },
    instructor: instructorProfileSchema,
    headline: { type: String, trim: true, maxlength: 80 },
    bio: { type: String, trim: true, maxlength: 300 },
    timezone: { type: String, trim: true, maxlength: 64 },
    notifications: { type: notificationsSchema, default: () => ({}) },
    deletedAt: Date,
    suspendedAt: Date,
    suspendedReason: String,
  },
  schemaOptions,
);

userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ publicSlug: 1 }, { unique: true, sparse: true });
// A partial index, not a sparse one: a sparse multikey index would still index users with `oauth: []`.
userSchema.index(
  { 'oauth.provider': 1, 'oauth.providerId': 1 },
  { unique: true, partialFilterExpression: { 'oauth.providerId': { $exists: true } } },
);
userSchema.index({ role: 1 });

export type UserRecord = InferSchemaType<typeof userSchema>;
export const User = model('User', userSchema);
