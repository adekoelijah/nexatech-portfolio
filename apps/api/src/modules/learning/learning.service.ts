import { Enrollment } from './enrollment.model.js';

/** A learner keeps access to a course after completing it. */
export async function hasCourseAccess(userId: string, courseId: string): Promise<boolean> {
  const enrollment = await Enrollment.exists({
    userId,
    courseId,
    status: ['ACTIVE', 'COMPLETED'],
  });
  return enrollment !== null;
}
