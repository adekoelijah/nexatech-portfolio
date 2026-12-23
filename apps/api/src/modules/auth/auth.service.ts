import type { LoginInput, ResetPasswordInput, SignupInput } from '@nexatech/shared';

import { env } from '../../config/env.js';
import { magicLinkMail, resetPasswordMail, verifyEmailMail } from '../../emails/index.js';
import { AppError } from '../../lib/errors.js';
import { trySendMail } from '../../lib/mailer.js';
import {
  claimVerifiedEmail,
  createUser,
  findActiveByEmail,
  findActiveById,
  findWithPasswordByEmail,
  setPasswordHash,
  type UserSummary,
} from '../users/index.js';
import { consumeAuthToken, issueAuthToken } from './authToken.service.js';
import { hashPassword, verifyPassword } from './password.js';
import { endAllSessions } from './session.service.js';

const webLink = (path: string, token: string) =>
  `${env.WEB_ORIGIN.replace(/\/$/, '')}${path}?token=${token}`;

/** Everyone signs up as a learner. Instructors are only created by admin approval. */
export async function signup({ name, email, password }: SignupInput): Promise<UserSummary> {
  const user = await createUser({ name, email, passwordHash: await hashPassword(password) });
  const token = await issueAuthToken('VERIFY_EMAIL', { id: user._id.toString(), email });
  await trySendMail(verifyEmailMail(email, user.name, webLink('/verify-email', token)));
  return user;
}

export async function login({ email, password }: LoginInput): Promise<UserSummary> {
  const user = await findWithPasswordByEmail(email);
  const valid = await verifyPassword(user?.passwordHash, password);
  if (!user || !valid) {
    // The same words for every failure, so this never reveals whether an address has an account.
    throw new AppError(
      401,
      'INVALID_CREDENTIALS',
      'Email or password is incorrect. If you signed in before with Google, GitHub or an email link, use that again, or reset your password.',
    );
  }
  return user;
}

/** Silent for unknown addresses, so the response does not reveal who has an account. */
export async function requestMagicLink(email: string): Promise<void> {
  const user = await findActiveByEmail(email);
  if (!user) return;
  const token = await issueAuthToken('MAGIC_LINK', { id: user._id.toString(), email });
  const url = `${env.API_URL.replace(/\/$/, '')}/v1/auth/magic-link/verify?token=${token}`;
  await trySendMail(magicLinkMail(email, url));
}

async function requireUser(userId: string): Promise<UserSummary> {
  const user = await findActiveById(userId);
  if (!user) throw new AppError(400, 'INVALID_TOKEN', 'This link is invalid or has expired');
  return user;
}

export async function signInWithMagicLink(token: string): Promise<UserSummary> {
  const { userId } = await consumeAuthToken('MAGIC_LINK', token);
  // First proof of ownership: drop any password and sessions created before it.
  if (await claimVerifiedEmail(userId, { removePassword: true })) await endAllSessions(userId);
  return requireUser(userId);
}

export async function verifyEmail(token: string): Promise<void> {
  const { userId } = await consumeAuthToken('VERIFY_EMAIL', token);
  await claimVerifiedEmail(userId, { removePassword: false });
}

export async function requestPasswordReset(email: string): Promise<void> {
  const user = await findActiveByEmail(email);
  if (!user) return;
  const token = await issueAuthToken('RESET_PASSWORD', { id: user._id.toString(), email });
  await trySendMail(resetPasswordMail(email, webLink('/reset-password', token)));
}

export async function resetPassword({ token, password }: ResetPasswordInput): Promise<void> {
  const { userId } = await consumeAuthToken('RESET_PASSWORD', token);
  await requireUser(userId);
  await setPasswordHash(userId, await hashPassword(password));
  // Receiving the reset link also proves ownership of the address.
  await claimVerifiedEmail(userId, { removePassword: false });
  await endAllSessions(userId);
}
