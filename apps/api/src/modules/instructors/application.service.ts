import { BANKS, type TeachApplicationInput, type TeachApplicationStatus } from '@nexatech/shared';

import { env } from '../../config/env.js';
import { teachApplicationMails } from '../../emails/index.js';
import { AppError, forbidden, unauthenticated } from '../../lib/errors.js';
import { trySendMail } from '../../lib/mailer.js';
import { findActiveById } from '../users/index.js';
import { InstructorApplication } from './instructorApplication.model.js';

export async function getApplicationStatus(userId: string): Promise<TeachApplicationStatus> {
  const application = await InstructorApplication.findOne({ userId }).select('status').lean();
  return { status: application?.status ?? 'NONE' };
}

/** The last four digits of the account payouts go to, if we were told it. */
export async function findBankLast4(userId: string): Promise<string | null> {
  const application = await InstructorApplication.findOne({ userId }).select('bank.last4').lean();
  return application?.bank?.last4 ?? null;
}

/**
 * Saves a teaching application. One per person, and only from a verified email, so the review
 * queue is not filled with throwaway accounts. Only the last four digits of the account number are
 * kept; the full number is collected again by Paystack at approval.
 */
export async function submitApplication(
  userId: string,
  input: TeachApplicationInput,
): Promise<TeachApplicationStatus> {
  const user = await findActiveById(userId);
  if (!user) throw unauthenticated();
  if (user.role !== 'LEARNER') throw forbidden('Only learner accounts can apply to teach');
  if (!user.emailVerifiedAt) {
    throw new AppError(403, 'FORBIDDEN', 'Verify your email before you apply to teach');
  }

  const bank = BANKS.find((entry) => entry.code === input.bankCode);
  if (!bank)
    throw new AppError(400, 'VALIDATION_ERROR', 'Choose your bank', {
      bankCode: 'Choose your bank',
    });

  try {
    await InstructorApplication.create({
      userId,
      headline: input.headline,
      bio: input.bio,
      portfolioUrl: input.portfolioUrl,
      topics: input.topics,
      courseIdea: input.courseIdea,
      sampleVideoUrl: input.sampleVideoUrl,
      bank: {
        code: bank.code,
        name: bank.name,
        last4: input.accountNumber.slice(-4),
        accountName: input.accountName,
      },
    });
  } catch (error) {
    if (typeof error === 'object' && error && 'code' in error && error.code === 11000) {
      throw new AppError(409, 'CONFLICT', 'You have already applied to teach');
    }
    throw error;
  }

  // The application is saved, so a failed email must not fail the request.
  for (const mail of teachApplicationMails({
    applicantEmail: user.email,
    applicantName: user.name,
    adminEmail: env.ADMIN_EMAIL,
    webOrigin: env.WEB_ORIGIN,
    headline: input.headline,
    topics: input.topics,
  })) {
    await trySendMail(mail);
  }

  return { status: 'PENDING' };
}
