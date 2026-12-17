import { randomUUID } from 'node:crypto';

import { ROLES, type Role } from '@nexatech/shared';
import { jwtVerify, SignJWT } from 'jose';
import mongoose from 'mongoose';
import { z } from 'zod';

import { env } from '../../config/env.js';
import { logger } from '../../config/logger.js';
import { hashToken, randomToken } from '../../lib/ids.js';
import { findActiveById, type UserSummary } from '../users/index.js';
import { revokeAdminSessions } from './adminSecurity.service.js';
import { RefreshToken } from './refreshToken.model.js';

export const ACCESS_TTL_SECONDS = 15 * 60;
export const REFRESH_TTL_SECONDS = 30 * 24 * 60 * 60;
/** A session that is not remembered still expires on the server after a day. */
export const SHORT_REFRESH_TTL_SECONDS = 24 * 60 * 60;
/** Two requests racing to refresh the same token is not theft. See `rotateSession`. */
export const ROTATION_GRACE_MS = 10_000;

const ISSUER = 'nexatech-api';
const key = new TextEncoder().encode(env.JWT_ACCESS_SECRET);
const claimsSchema = z.object({ sub: z.string(), role: z.enum(ROLES) });

export interface SessionMeta {
  userAgent?: string;
  ip?: string;
}

export interface SessionTokens {
  accessToken: string;
  refreshToken: string;
}

export function signAccessToken(userId: string, role: Role): Promise<string> {
  return new SignJWT({ role })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setIssuer(ISSUER)
    .setIssuedAt()
    .setExpirationTime(`${ACCESS_TTL_SECONDS}s`)
    .sign(key);
}

export async function verifyAccessToken(token: string) {
  try {
    const { payload } = await jwtVerify(token, key, { issuer: ISSUER, algorithms: ['HS256'] });
    const claims = claimsSchema.parse(payload);
    return { id: claims.sub, role: claims.role };
  } catch {
    return null;
  }
}

async function issueTokens(
  user: { id: string; role: Role },
  family: string,
  meta: SessionMeta,
  persistent: boolean,
): Promise<SessionTokens> {
  const refreshToken = randomToken();
  await RefreshToken.create({
    userId: user.id,
    tokenHash: hashToken(refreshToken),
    family,
    ...meta,
    persistent,
    expiresAt: new Date(
      Date.now() + (persistent ? REFRESH_TTL_SECONDS : SHORT_REFRESH_TTL_SECONDS) * 1000,
    ),
  });
  return { accessToken: await signAccessToken(user.id, user.role), refreshToken };
}

export function startSession(
  user: UserSummary,
  meta: SessionMeta,
  persistent = true,
): Promise<SessionTokens> {
  return issueTokens({ id: user._id.toString(), role: user.role }, randomUUID(), meta, persistent);
}

export type RotationResult =
  | { status: 'rotated'; tokens: SessionTokens; user: UserSummary; persistent: boolean }
  /** Another request rotated this token moments ago; the browser already has the new one. */
  | { status: 'raced' }
  | { status: 'invalid' };

/**
 * Every refresh token works once. Presenting a used one revokes its whole family, except within
 * a short grace window, where nothing is issued and nothing is revoked.
 */
export async function rotateSession(token: string, meta: SessionMeta): Promise<RotationResult> {
  const tokenHash = hashToken(token);
  const now = new Date();

  const current = await RefreshToken.findOneAndUpdate(
    { tokenHash, revokedAt: null, expiresAt: mongoose.trusted({ $gt: now }) },
    { $set: { revokedAt: now } },
  ).lean();

  if (!current) {
    const reused = await RefreshToken.findOne({ tokenHash }).select('family revokedAt').lean();
    if (!reused?.revokedAt) return { status: 'invalid' };

    const familyStillActive = await RefreshToken.exists({ family: reused.family, revokedAt: null });
    if (familyStillActive && now.getTime() - reused.revokedAt.getTime() < ROTATION_GRACE_MS) {
      return { status: 'raced' };
    }
    logger.warn({ family: reused.family }, 'Refresh token reuse: revoking the session family');
    await revokeFamily(reused.family);
    return { status: 'invalid' };
  }

  const user = await findActiveById(current.userId.toString());
  if (!user) return { status: 'invalid' };
  const tokens = await issueTokens(
    { id: user._id.toString(), role: user.role },
    current.family,
    meta,
    current.persistent !== false,
  );
  return { status: 'rotated', tokens, user, persistent: current.persistent !== false };
}

async function revokeFamily(family: string): Promise<void> {
  await RefreshToken.updateMany({ family, revokedAt: null }, { $set: { revokedAt: new Date() } });
}

export async function endSession(token: string): Promise<void> {
  const record = await RefreshToken.findOne({ tokenHash: hashToken(token) })
    .select('family')
    .lean();
  if (record) await revokeFamily(record.family);
}

export async function endAllSessions(userId: string): Promise<void> {
  await revokeAdminSessions(userId);
  await RefreshToken.updateMany({ userId, revokedAt: null }, { $set: { revokedAt: new Date() } });
}
