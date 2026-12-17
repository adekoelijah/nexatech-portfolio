import mongoose from 'mongoose';

import { Enrollment } from './enrollment.model.js';

/** A learner keeps access to a course after completing it. */
export async function hasCourseAccess(userId: string, courseId: string): Promise<boolean> {
  const enrollment = await Enrollment.exists({
    userId,
    courseId,
    status: mongoose.trusted({ $in: ['ACTIVE', 'COMPLETED'] }),
  });
  return enrollment !== null;
}

/** The learner's enrollment in a course, for checking which cohort's classes they may join. */
export function findCourseEnrollment(userId: string, courseId: string) {
  return Enrollment.findOne({
    userId,
    courseId,
    status: mongoose.trusted({ $in: ['ACTIVE', 'COMPLETED'] }),
  })
    .select('cohortId')
    .lean();
}
