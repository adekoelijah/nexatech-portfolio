import {
  DEFAULT_NOTIFICATIONS,
  type Account,
  type ChangePasswordInput,
  type OAuthProvider,
} from '@nexatech/shared';
import mongoose from 'mongoose';

import { hashToken } from '../../lib/ids.js';
import { AppError, unauthenticated } from '../../lib/errors.js';
import { findAccount, removeOAuthAccount, setPasswordHash } from '../users/index.js';
import { hashPassword, verifyPassword } from './password.js';
import { RefreshToken } from './refreshToken.model.js';
import { endAllSessions } from './session.service.js';

/** "Edge on Windows" reads better than a user-agent string, and reveals less. */
export function describeDevice(userAgent = ''): string {
  const browser = [
    ['Edg/', 'Edge'],
    ['OPR/', 'Opera'],
    ['Firefox/', 'Firefox'],
    ['Chrome/', 'Chrome'],
    ['Safari/', 'Safari'],
  ].find(([mark]) => userAgent.includes(mark as string))?.[1];
  const system = [
    ['iPhone', 'iPhone'],
    ['iPad', 'iPad'],
    ['Android', 'Android'],
    ['Windows', 'Windows'],
    ['Mac OS', 'macOS'],
    ['Linux', 'Linux'],
  ].find(([mark]) => userAgent.includes(mark as string))?.[1];
  if (!browser && !system) return 'Unknown device';
  return `${browser ?? 'Browser'} on ${system ?? 'unknown system'}`;
}

/** The sign-in this request belongs to, read from its refresh token. */
async function currentFamily(refreshToken: string | null): Promise<string | null> {
  if (!refreshToken) return null;
  const record = await RefreshToken.findOne({ tokenHash: hashToken(refreshToken) })
    .select('family')
    .lean();
  return record?.family ?? null;
}

async function requireAccount(userId: string) {
  const user = await findAccount(userId);
  if (!user) throw unauthenticated();
  return user;
}

export async function getAccount(userId: string, refreshToken: string | null): Promise<Account> {
  const [user, family, tokens] = await Promise.all([
    requireAccount(userId),
    currentFamily(refreshToken),
    RefreshToken.find({
      userId,
      revokedAt: null,
      expiresAt: mongoose.trusted({ $gt: new Date() }),
    })
      .sort({ createdAt: -1 })
      .select('family userAgent createdAt')
      .limit(50)
      .lean(),
  ]);
  const sessions = new Map<string, Account['sessions'][number]>();
  for (const token of tokens) {
    if (sessions.has(token.family)) continue;
    sessions.set(token.family, {
      id: token.family,
      device: describeDevice(token.userAgent ?? ''),
      lastActiveAt: token.createdAt.toISOString(),
      current: token.family === family,
    });
  }
  return {
    name: user.name,
    email: user.email,
    image: user.image ?? null,
    emailVerified: Boolean(user.emailVerifiedAt),
    hasPassword: Boolean(user.passwordHash),
    providers: user.oauth.map((account) => account.provider),
    connections: user.oauth.map((account) => ({
      provider: account.provider,
      username: account.username ?? null,
    })),
    headline: user.headline ?? '',
    bio: user.bio ?? '',
    timezone: user.timezone ?? '',
    notifications: { ...DEFAULT_NOTIFICATIONS, ...user.notifications },
    sessions: [...sessions.values()].sort((a, b) => Number(b.current) - Number(a.current)),
  };
}

/**
 * Sets or changes the password, then signs every device out. The caller starts a fresh session
 * for this one. Returns whether that session should survive closing the browser.
 */
export async function changePassword(
  userId: string,
  { currentPassword, newPassword }: ChangePasswordInput,
  refreshToken: string | null,
): Promise<{ persistent: boolean }> {
  const user = await requireAccount(userId);
  if (user.passwordHash) {
    const valid = await verifyPassword(user.passwordHash, currentPassword ?? '');
    if (!valid) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Your current password is incorrect', {
        currentPassword: 'Your current password is incorrect',
      });
    }
  }
  const record = refreshToken
    ? await RefreshToken.findOne({ tokenHash: hashToken(refreshToken) })
        .select('persistent')
        .lean()
    : null;
  await setPasswordHash(userId, await hashPassword(newPassword));
  await endAllSessions(userId);
  return { persistent: record?.persistent !== false };
}

/** Signs out one other device, or all of them when no id is given. Never the current one. */
export async function revokeSessions(
  userId: string,
  refreshToken: string | null,
  sessionId?: string,
): Promise<void> {
  const family = await currentFamily(refreshToken);
  if (sessionId && sessionId === family) {
    throw new AppError(400, 'BAD_REQUEST', 'Use Sign out to end this session');
  }
  await RefreshToken.updateMany(
    {
      userId,
      revokedAt: null,
      family: sessionId ?? mongoose.trusted({ $ne: family }),
    },
    { $set: { revokedAt: new Date() } },
  );
}

/**
 * Unlinks a sign-in provider. Refused when it is the only way left to sign in, so nobody locks
 * themselves out of their own account.
 */
export async function disconnectProvider(userId: string, provider: OAuthProvider): Promise<void> {
  const user = await requireAccount(userId);
  if (!user.oauth.some((account) => account.provider === provider)) {
    throw new AppError(404, 'NOT_FOUND', 'That account is not connected');
  }
  const otherMethods = user.oauth.filter((account) => account.provider !== provider).length;
  if (!user.passwordHash && otherMethods === 0) {
    throw new AppError(400, 'BAD_REQUEST', 'Set a password first, so you can still sign in');
  }
  await removeOAuthAccount(userId, provider);
}
