/**
 * The admin second factor. Attempts are counted in the database before a code is checked, so the
 * lockout holds under parallel guessing and does not depend on an outside rate limiter.
 */
import { randomBytes } from 'node:crypto';

import mongoose from 'mongoose';

import { AppError } from '../../lib/errors.js';
import { hashToken, randomToken } from '../../lib/ids.js';
import { open, seal } from '../../lib/secretBox.js';
import { matchTotp, newTotpSecret } from '../../lib/totp.js';
import { findAccount } from '../users/index.js';
import { AdminMfa } from './adminMfa.model.js';
import { AdminSession } from './adminSession.model.js';
import { verifyPassword } from './password.js';

export const ADMIN_IDLE_MS = 15 * 60_000;
export const ADMIN_MAX_MS = 8 * 60 * 60_000;
export const STEP_UP_MS = 5 * 60_000;
export const MAX_ATTEMPTS = 5;
export const LOCK_MS = 15 * 60_000;
const RECOVERY_CODES = 10;

export interface Device {
  userAgent?: string;
  ip?: string;
}

const wrongCode = () =>
  new AppError(400, 'VALIDATION_ERROR', 'That code is not right', {
    code: 'That code is not right',
  });
const locked = () =>
  new AppError(429, 'RATE_LIMITED', 'Too many attempts. Try again in 15 minutes.');

/** Counts one attempt, atomically, and refuses once the limit is passed. */
async function spendAttempt(userId: string) {
  // A lock that has run out starts a fresh count.
  await AdminMfa.updateOne(
    { userId, lockedUntil: mongoose.trusted({ $lte: new Date() }) },
    { $set: { attempts: 0 }, $unset: { lockedUntil: 1 } },
  );
  const record = await AdminMfa.findOneAndUpdate(
    { userId },
    { $inc: { attempts: 1 } },
    { returnDocument: 'after' },
  ).lean();
  if (!record) throw new AppError(403, 'MFA_SETUP_REQUIRED', 'Set up two-step sign-in first');
  if (record.lockedUntil) throw locked();
  if (record.attempts > MAX_ATTEMPTS) {
    await AdminMfa.updateOne({ userId }, { $set: { lockedUntil: new Date(Date.now() + LOCK_MS) } });
    throw locked();
  }
  return record;
}

const clearAttempts = (userId: string) => AdminMfa.updateOne({ userId }, { $set: { attempts: 0 } });

/** Accepts a current code once. */
async function useTotp(userId: string, secret: string, code: string): Promise<boolean> {
  const step = matchTotp(open(secret), code);
  if (step === null) return false;
  const used = await AdminMfa.updateOne(
    { userId, lastStep: mongoose.trusted({ $lt: step }) },
    { $set: { lastStep: step } },
  );
  return used.modifiedCount === 1;
}

const recoveryHash = (code: string) =>
  hashToken(`recovery:${code.replace(/-/g, '').toLowerCase()}`);

function newRecoveryCodes(): string[] {
  return Array.from({ length: RECOVERY_CODES }, () => {
    const raw = randomBytes(6).toString('hex');
    return `${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8)}`;
  });
}

async function startAdminSession(userId: string, device: Device): Promise<string> {
  const token = randomToken();
  const now = new Date();
  await AdminSession.create({
    userId,
    tokenHash: hashToken(token),
    userAgent: device.userAgent ?? '',
    ip: device.ip ?? '',
    verifiedAt: now,
    lastSeenAt: now,
    expiresAt: new Date(now.getTime() + ADMIN_MAX_MS),
  });
  return token;
}

export async function mfaState(userId: string) {
  const [record, account] = await Promise.all([
    AdminMfa.findOne({ userId }).select('enabledAt').lean(),
    findAccount(userId),
  ]);
  return { enrolled: Boolean(record?.enabledAt), hasPassword: Boolean(account?.passwordHash) };
}

/** Creates a secret to scan. Nothing is switched on until a code from it is confirmed. */
export async function beginEnrolment(userId: string, password: string | undefined) {
  const account = await findAccount(userId);
  if (!account) throw new AppError(401, 'UNAUTHENTICATED', 'Sign in to continue');
  const existing = await AdminMfa.findOne({ userId }).select('enabledAt').lean();
  if (existing?.enabledAt) {
    throw new AppError(409, 'CONFLICT', 'Two-step sign-in is already set up');
  }
  if (!existing) {
    await AdminMfa.updateOne(
      { userId },
      { $setOnInsert: { secret: seal(newTotpSecret()) } },
      { upsert: true },
    );
  }
  // A stolen session must not be enough to attach the thief's own authenticator.
  if (account.passwordHash) {
    await spendAttempt(userId);
    if (!password || !(await verifyPassword(account.passwordHash, password))) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Your password is not right', {
        password: 'Your password is not right',
      });
    }
    await clearAttempts(userId);
  }
  const secret = newTotpSecret();
  await AdminMfa.updateOne({ userId }, { $set: { secret: seal(secret) } });
  const label = encodeURIComponent(`NexaTech Admin:${account.email}`);
  return {
    secret,
    otpauthUrl: `otpauth://totp/${label}?secret=${secret}&issuer=NexaTech%20Admin&digits=6&period=30`,
  };
}

export async function confirmEnrolment(userId: string, code: string, device: Device) {
  const record = await spendAttempt(userId);
  if (record.enabledAt) throw new AppError(409, 'CONFLICT', 'Two-step sign-in is already set up');
  if (!(await useTotp(userId, record.secret, code))) throw wrongCode();
  const recoveryCodes = newRecoveryCodes();
  await AdminMfa.updateOne(
    { userId },
    {
      $set: { enabledAt: new Date(), attempts: 0, recoveryHashes: recoveryCodes.map(recoveryHash) },
    },
  );
  return { recoveryCodes, token: await startAdminSession(userId, device) };
}

export async function verifySecondFactor(userId: string, code: string, device: Device) {
  const record = await spendAttempt(userId);
  if (!record.enabledAt) {
    throw new AppError(403, 'MFA_SETUP_REQUIRED', 'Set up two-step sign-in first');
  }
  const usedRecovery = !/^\d{6}$/.test(code);
  if (usedRecovery) {
    const used = await AdminMfa.updateOne(
      { userId, recoveryHashes: recoveryHash(code) },
      { $pull: { recoveryHashes: recoveryHash(code) } },
    );
    if (used.modifiedCount !== 1) throw wrongCode();
  } else if (!(await useTotp(userId, record.secret, code))) {
    throw wrongCode();
  }
  await clearAttempts(userId);
  return { token: await startAdminSession(userId, device), usedRecovery };
}

/** A fresh code, inside an existing admin session, before a sensitive action. */
export async function stepUp(userId: string, sessionId: string, code: string): Promise<void> {
  const record = await spendAttempt(userId);
  if (!(await useTotp(userId, record.secret, code))) throw wrongCode();
  await clearAttempts(userId);
  await AdminSession.updateOne({ _id: sessionId, userId }, { $set: { verifiedAt: new Date() } });
}

/** The live session behind a cookie, or null. Using it pushes back the idle timeout. */
export async function findAdminSession(token: string, userId: string, userAgent: string) {
  const now = Date.now();
  const session = await AdminSession.findOneAndUpdate(
    {
      tokenHash: hashToken(token),
      userId,
      userAgent,
      revokedAt: null,
      expiresAt: mongoose.trusted({ $gt: new Date(now) }),
      lastSeenAt: mongoose.trusted({ $gt: new Date(now - ADMIN_IDLE_MS) }),
    },
    { $set: { lastSeenAt: new Date(now) } },
    { returnDocument: 'after' },
  ).lean();
  if (!session) return null;
  return { id: session._id.toString(), freshCode: now - session.verifiedAt.getTime() < STEP_UP_MS };
}

export function listAdminSessions(userId: string) {
  return AdminSession.find({
    userId,
    revokedAt: null,
    expiresAt: mongoose.trusted({ $gt: new Date() }),
    lastSeenAt: mongoose.trusted({ $gt: new Date(Date.now() - ADMIN_IDLE_MS) }),
  })
    .sort({ lastSeenAt: -1 })
    .lean();
}

export async function revokeAdminSessions(userId: string, onlyId?: string): Promise<void> {
  await AdminSession.updateMany(
    { userId, revokedAt: null, ...(onlyId && { _id: onlyId }) },
    { $set: { revokedAt: new Date() } },
  );
}

export async function revokeAdminToken(token: string): Promise<void> {
  await AdminSession.updateOne(
    { tokenHash: hashToken(token) },
    { $set: { revokedAt: new Date() } },
  );
}

export async function regenerateRecoveryCodes(userId: string): Promise<string[]> {
  const codes = newRecoveryCodes();
  await AdminMfa.updateOne({ userId }, { $set: { recoveryHashes: codes.map(recoveryHash) } });
  return codes;
}

/** For the operator script only: the admin lost both the authenticator and the recovery codes. */
export async function resetSecondFactor(userId: string): Promise<void> {
  await AdminMfa.deleteOne({ userId });
  await revokeAdminSessions(userId);
}
