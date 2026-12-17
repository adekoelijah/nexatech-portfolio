import type { GradeInput } from '@nexatech/shared';
import mongoose, { type Types } from 'mongoose';

import { AppError, forbidden } from '../../lib/errors.js';
import { findCoursesByIds } from '../catalog/index.js';
import { issueEarnedCertificates } from './completion.service.js';
import { Enrollment } from './enrollment.model.js';
import { Notification } from './notification.model.js';
import { recordCompletion } from './progress.service.js';
import { Submission } from './submission.model.js';

export function findEnrollmentsForCourses(courseIds: Types.ObjectId[]) {
  return Enrollment.find({
    courseId: mongoose.trusted({ $in: courseIds }),
    status: mongoose.trusted({ $in: ['ACTIVE', 'COMPLETED'] }),
  })
    .sort({ createdAt: -1 })
    .select('userId courseId status progress.percent createdAt')
    .limit(5000)
    .lean();
}

export async function findSubmissionsFor(instructorId: string) {
  const [waiting, graded] = await Promise.all([
    // Oldest first: whoever has waited longest is next.
    Submission.find({ instructorId, status: 'SUBMITTED' }).sort({ createdAt: 1 }).limit(100).lean(),
    Submission.find({ instructorId, status: mongoose.trusted({ $ne: 'SUBMITTED' }) })
      .sort({ gradedAt: -1 })
      .limit(30)
      .lean(),
  ]);
  return { waiting, graded };
}

export async function notifyUsers(
  userIds: Types.ObjectId[],
  notice: { type: string; title: string; link: string },
): Promise<void> {
  if (userIds.length === 0) return;
  await Notification.insertMany(userIds.map((userId) => ({ userId, ...notice })));
}

/** Records the grade, counts a pass towards progress and tells the learner. */
export async function gradeSubmission(
  submissionId: string,
  instructorId: string,
  { status, feedback }: GradeInput,
): Promise<void> {
  const submission = await Submission.findById(submissionId).select('instructorId').lean();
  if (!submission) throw new AppError(404, 'NOT_FOUND', 'Submission not found');
  if (submission.instructorId.toString() !== instructorId) {
    throw forbidden('This submission is not from your course');
  }
  // The status in the filter means two tabs cannot grade the same work twice.
  const graded = await Submission.findOneAndUpdate(
    { _id: submissionId, status: 'SUBMITTED' },
    { $set: { status, feedback, gradedBy: instructorId, gradedAt: new Date() } },
    { returnDocument: 'after' },
  ).lean();
  if (!graded) throw new AppError(409, 'CONFLICT', 'This work has already been graded');

  if (status === 'PASSED') {
    const [course] = await findCoursesByIds([graded.courseId]);
    // A learner whose access was refunded can still be graded, but gains no progress.
    if (course) {
      await recordCompletion(graded.userId.toString(), course, graded.lessonId.toString()).catch(
        (error: unknown) => {
          if (!(error instanceof AppError && error.status === 403)) throw error;
        },
      );
    }
    // Passing the last piece of work finishes the course.
    await issueEarnedCertificates(graded.userId.toString());
  }
  await notifyUsers([graded.userId], {
    type: 'ASSIGNMENT_GRADED',
    title:
      status === 'PASSED' ? 'Your assignment passed' : 'Your assignment needs a little more work',
    link: '/assignments',
  });
}
