import type { AuthTokenPurpose } from '@nexatech/shared';
import mongoose from 'mongoose';

import { AppError } from '../../lib/errors.js';
import { hashToken, randomToken } from '../../lib/ids.js';
import { AuthToken } from './authToken.model.js';

const MINUTE = 60_000;
const LIFETIME_MS: Record<AuthTokenPurpose, number> = {
  VERIFY_EMAIL: 24 * 60 * MINUTE,
  RESET_PASSWORD: 30 * MINUTE,
  MAGIC_LINK: 30 * MINUTE,
};

export async function issueAuthToken(
  purpose: AuthTokenPurpose,
  user: { id: string; email: string },
): Promise<string> {
  const token = randomToken();
  await AuthToken.create({
    userId: user.id,
    email: user.email,
    purpose,
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + LIFETIME_MS[purpose]),
  });
  return token;
}

/** Single use: the same atomic update that reads the token marks it as used. */
export async function consumeAuthToken(purpose: AuthTokenPurpose, token: string) {
  const record = await AuthToken.findOneAndUpdate(
    {
      tokenHash: hashToken(token),
      purpose,
      usedAt: null,
      expiresAt: mongoose.trusted({ $gt: new Date() }),
    },
    { $set: { usedAt: new Date() } },
  ).lean();

  if (!record?.userId) {
    throw new AppError(400, 'INVALID_TOKEN', 'This link is invalid or has expired');
  }
  return { userId: record.userId.toString(), email: record.email };
}
