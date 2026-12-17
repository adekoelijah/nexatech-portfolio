/** Decides when a course is finished, and has the certificate issued. */
import mongoose, { type Types } from 'mongoose';

import { findCoursesByIds } from '../catalog/index.js';
import { certifiedCourseIds, issueCertificate } from '../certificates/index.js';
import { findNamesByIds } from '../users/index.js';
import { Enrollment } from './enrollment.model.js';

/**
 * Issues any certificate the learner has earned and does not hold yet. The evidence is completed
 * lessons: a status or a percentage alone is not enough.
 */
export async function issueEarnedCertificates(userId: string): Promise<void> {
  const [enrollments, certified] = await Promise.all([
    Enrollment.find({ userId, status: mongoose.trusted({ $in: ['ACTIVE', 'COMPLETED'] }) })
      .select('userId courseId status progress')
      .lean(),
    certifiedCourseIds(userId),
  ]);
  const open = enrollments.filter((e) => !certified.has(e.courseId.toString()));
  if (open.length === 0) return;

  const courses = await findCoursesByIds(open.map((e) => e.courseId));
  for (const enrollment of open) {
    const course = courses.find((c) => c._id.equals(enrollment.courseId));
    if (!course) continue;
    const required = course.modules.flatMap((m) => [...m.lessons]).filter((l) => l.required);
    const done = new Set(
      enrollment.progress?.lessons.filter((l) => l.completedAt).map((l) => l.lessonId.toString()),
    );
    if (required.length === 0 || !required.every((l) => done.has(l._id.toString()))) continue;

    const names = await findNamesByIds([enrollment.userId as Types.ObjectId, course.instructorId]);
    const learnerName = names.get(enrollment.userId.toString());
    if (!learnerName) continue;
    const minutes = required.reduce((sum, l) => sum + (l.durationMin ?? 0), 0);

    await issueCertificate({
      userId: enrollment.userId,
      courseId: course._id,
      learnerName,
      courseTitle: course.title,
      level: course.level,
      instructorName: names.get(course.instructorId.toString()) ?? 'NexaTech Institute',
      lessonCount: required.length,
      hours: Math.round((minutes / 60) * 2) / 2,
    });
    if (enrollment.status !== 'COMPLETED') {
      await Enrollment.updateOne(
        { _id: enrollment._id, status: 'ACTIVE' },
        { $set: { status: 'COMPLETED', completedAt: new Date() } },
      );
    }
  }
}
