/** The queue of people asking to teach. */
import type { ApplicationStatus } from '@nexatech/shared';

import { AppError } from '../../lib/errors.js';
import { InstructorApplication } from './instructorApplication.model.js';

export function findApplications(status: ApplicationStatus, limit = 100) {
  return InstructorApplication.find({ status }).sort({ createdAt: 1 }).limit(limit).lean();
}

export const countPendingApplications = () =>
  InstructorApplication.countDocuments({ status: 'PENDING' });

export async function findApplication(id: string) {
  const application = await InstructorApplication.findById(id).lean();
  if (!application) throw new AppError(404, 'NOT_FOUND', 'Application not found');
  return application;
}

/** Takes a pending application. Only one request can, however many arrive together. */
export async function claimApplication(
  id: string,
  reviewerId: string,
  status: 'APPROVED' | 'DECLINED',
): Promise<void> {
  const claimed = await InstructorApplication.updateOne(
    { _id: id, status: 'PENDING' },
    { $set: { status, reviewedBy: reviewerId, reviewedAt: new Date() } },
  );
  if (claimed.modifiedCount !== 1) {
    throw new AppError(409, 'CONFLICT', 'This application has already been decided');
  }
}

/** Puts it back in the queue when approving could not be finished. */
export async function releaseApplication(id: string): Promise<void> {
  await InstructorApplication.updateOne(
    { _id: id },
    { $set: { status: 'PENDING' }, $unset: { reviewedBy: 1, reviewedAt: 1 } },
  );
}
