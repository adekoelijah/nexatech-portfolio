import type {
  Me,
  NotificationPrefs,
  OAuthProvider,
  Role,
  UpdateProfileInput,
} from '@nexatech/shared';
import mongoose, { type Types } from 'mongoose';

import { AppError } from '../../lib/errors.js';
import { MAX_OAUTH_ACCOUNTS, User } from './user.model.js';

export interface UserSummary {
  _id: Types.ObjectId;
  name: string;
  email: string;
  role: Role;
  emailVerifiedAt?: Date | null;
  image?: string | null;
}

const SUMMARY_FIELDS = 'name email role emailVerifiedAt image';

export function toMe(user: UserSummary): Me {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    emailVerified: Boolean(user.emailVerifiedAt),
    image: user.image ?? null,
  };
}

export function findActiveById(id: string): Promise<UserSummary | null> {
  return User.findOne({ _id: id, deletedAt: null, suspendedAt: null })
    .select(SUMMARY_FIELDS)
    .lean();
}

export function findActiveByEmail(email: string): Promise<UserSummary | null> {
  return User.findOne({ email, deletedAt: null, suspendedAt: null }).select(SUMMARY_FIELDS).lean();
}

export function findWithPasswordByEmail(email: string) {
  return User.findOne({ email, deletedAt: null, suspendedAt: null })
    .select(`${SUMMARY_FIELDS} +passwordHash`)
    .lean();
}

export function findByOAuth(
  provider: OAuthProvider,
  providerId: string,
): Promise<UserSummary | null> {
  return User.findOne({
    oauth: mongoose.trusted({ $elemMatch: { provider, providerId } }),
    deletedAt: null,
    suspendedAt: null,
  })
    .select(SUMMARY_FIELDS)
    .lean();
}

export async function createUser(input: {
  name: string;
  email: string;
  passwordHash?: string;
  emailVerifiedAt?: Date;
  image?: string;
  oauth?: { provider: OAuthProvider; providerId: string; username?: string }[];
}): Promise<UserSummary> {
  try {
    const user = await User.create(input);
    return user.toObject();
  } catch (error) {
    // The unique index on email decides, so two concurrent signups cannot both win.
    if (error instanceof mongoose.mongo.MongoServerError && error.code === 11000) {
      throw new AppError(409, 'EMAIL_TAKEN', 'An account with this email already exists', {
        email: 'An account with this email already exists',
      });
    }
    throw error;
  }
}

/**
 * Marks an email as verified the first time its owner proves control of it. Any password set
 * before that proof may belong to someone else, so callers can ask for it to be removed.
 * Returns true only when the account was unverified until now.
 */
export async function claimVerifiedEmail(
  userId: string,
  { removePassword }: { removePassword: boolean },
): Promise<boolean> {
  const result = await User.updateOne(
    { _id: userId, emailVerifiedAt: null },
    {
      $set: { emailVerifiedAt: new Date() },
      ...(removePassword && { $unset: { passwordHash: 1 } }),
    },
  );
  return result.modifiedCount === 1;
}

export async function setPasswordHash(userId: string, passwordHash: string): Promise<void> {
  await User.updateOne({ _id: userId }, { $set: { passwordHash } });
}

/** Links a provider unless one of the same kind is already linked or the limit is reached. */
export async function addOAuthAccount(
  userId: string,
  account: { provider: OAuthProvider; providerId: string; username?: string },
): Promise<boolean> {
  const result = await User.updateOne(
    {
      _id: userId,
      'oauth.provider': mongoose.trusted({ $ne: account.provider }),
      [`oauth.${MAX_OAUTH_ACCOUNTS - 1}`]: mongoose.trusted({ $exists: false }),
    },
    { $push: { oauth: account } },
  );
  return result.modifiedCount === 1;
}

/** Unlinks a provider. The caller makes sure another way to sign in remains. */
export async function removeOAuthAccount(
  userId: string,
  provider: OAuthProvider,
): Promise<boolean> {
  const result = await User.updateOne({ _id: userId }, { $pull: { oauth: { provider } } });
  return result.modifiedCount === 1;
}

/** What the settings page needs to know. The password hash never leaves the auth module. */
export function findAccount(userId: string) {
  return User.findOne({ _id: userId, deletedAt: null })
    .select(`${SUMMARY_FIELDS} oauth headline bio timezone notifications +passwordHash`)
    .lean();
}

/** An empty optional field is removed, so clearing a field really clears it. */
export async function updateProfile(userId: string, input: UpdateProfileInput): Promise<void> {
  const set: Record<string, string> = { name: input.name };
  const unset: Record<string, 1> = {};
  for (const key of ['headline', 'bio', 'timezone'] as const) {
    const value = input[key];
    if (value === undefined) continue;
    if (value === '') unset[key] = 1;
    else set[key] = value;
  }
  await User.updateOne(
    { _id: userId },
    { $set: set, ...(Object.keys(unset).length > 0 && { $unset: unset }) },
  );
}

/** Only the switches that were sent change, so two tabs cannot overwrite each other. */
export async function updateNotifications(
  userId: string,
  changes: Partial<NotificationPrefs>,
): Promise<void> {
  const set = Object.fromEntries(
    Object.entries(changes).map(([key, value]) => [`notifications.${key}`, value]),
  );
  await User.updateOne({ _id: userId }, { $set: set });
}

/** Display names only, for showing who did something. */
export async function findNamesByIds(ids: Types.ObjectId[]): Promise<Map<string, string>> {
  const users = await User.find({ _id: mongoose.trusted({ $in: ids }) })
    .select('name')
    .lean();
  return new Map(users.map((user) => [user._id.toString(), user.name]));
}

/** What every request needs to know now, whatever the access token said when it was signed. */
export async function findAccessState(id: string): Promise<{ role: Role } | null> {
  if (!mongoose.isValidObjectId(id)) return null;
  return User.findOne({ _id: id, deletedAt: null, suspendedAt: null }).select('role').lean();
}
