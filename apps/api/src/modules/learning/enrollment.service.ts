import type { EnrollResult, LearnerCourse, SubmitAssignmentInput } from '@nexatech/shared';
import mongoose from 'mongoose';

import { env } from '../../config/env.js';
import { AppError, forbidden } from '../../lib/errors.js';
import {
  countEnrollment,
  findCoursesByIds,
  findPublishedBySlug,
  listPublishedCourses,
} from '../catalog/index.js';
import { Enrollment } from './enrollment.model.js';
import { resumeLesson } from './lesson.service.js';
import { Submission } from './submission.model.js';

/**
 * Choosing a course. The price is read from the database, never from the client.
 *
 * A free course opens at once. A paid one holds the learner's seat as PENDING: it appears on their
 * list and they can start on the free lessons, and the rest opens when the payment is confirmed.
 * Choosing again changes nothing.
 */
export async function enroll(userId: string, courseSlug: string): Promise<EnrollResult> {
  const course = await findPublishedBySlug(courseSlug);
  if (!course) throw new AppError(404, 'NOT_FOUND', 'This course is not open for enrollment yet');
  const open = course.price.ngn === 0 || env.ENROLLMENT_WITHOUT_PAYMENT;

  // An upsert, so pressing the button twice, or in two tabs, makes one enrollment.
  const created = await Enrollment.updateOne(
    { userId, courseId: course._id },
    { $setOnInsert: { status: open ? 'ACTIVE' : 'PENDING' } },
    { upsert: true },
  );
  if (created.upsertedCount === 1) {
    if (open) await countEnrollment(course._id);
  } else if (open) {
    // A held seat becomes a real one once the course is open to this learner.
    const promoted = await Enrollment.updateOne(
      { userId, courseId: course._id, status: 'PENDING' },
      { $set: { status: 'ACTIVE' } },
    );
    if (promoted.modifiedCount === 1) await countEnrollment(course._id);
  }

  const current = await Enrollment.findOne({ userId, courseId: course._id })
    .select('status')
    .lean();
  if (current?.status === 'REFUNDED') {
    throw forbidden('Your access to this course was refunded. Contact us to join again.');
  }
  const lessonId = await resumeLesson(userId, courseSlug).catch(() => null);
  return { status: current?.status === 'PENDING' ? 'PENDING' : 'ACTIVE', lessonId };
}

export async function submitAssignment(
  userId: string,
  { lessonId, repoUrl, liveUrl }: SubmitAssignmentInput,
): Promise<void> {
  const enrollments = await Enrollment.find({
    userId,
    status: mongoose.trusted({ $in: ['ACTIVE', 'COMPLETED'] }),
  })
    .select('courseId')
    .lean();
  const courses = await findCoursesByIds(enrollments.map((e) => e.courseId));
  // The lesson must be an assignment in a course this learner is enrolled in.
  const course = courses.find((c) =>
    c.modules.some((m) =>
      m.lessons.some((l) => l._id.toString() === lessonId && l.type === 'ASSIGNMENT'),
    ),
  );
  if (!course) throw forbidden('You are not enrolled in this assignment');

  const open = await Submission.exists({
    userId,
    lessonId,
    status: mongoose.trusted({ $in: ['SUBMITTED', 'PASSED'] }),
  });
  if (open) throw new AppError(409, 'CONFLICT', 'You have already submitted this assignment');

  await Submission.create({
    userId,
    courseId: course._id,
    lessonId,
    instructorId: course.instructorId,
    repoUrl,
    liveUrl,
  });
}

/** The catalogue as this learner sees it: each course says whether they already have it. */
export async function listCourses(userId: string): Promise<LearnerCourse[]> {
  const [courses, enrollments] = await Promise.all([
    listPublishedCourses(),
    Enrollment.find({
      userId,
      status: mongoose.trusted({ $in: ['PENDING', 'ACTIVE', 'COMPLETED'] }),
    })
      .select('courseId status')
      .lean(),
  ]);
  const state = new Map(enrollments.map((e) => [e.courseId.toString(), e.status]));
  return courses.map((course) => ({
    slug: course.slug,
    title: course.title,
    summary: course.summary,
    level: course.level,
    format: course.format,
    track: course.trackName,
    lessons: course.modules.reduce((sum, module) => sum + module.lessons.length, 0),
    price: (course.price?.ngn ?? 0) / 100,
    enrolled: ['ACTIVE', 'COMPLETED'].includes(state.get(course._id.toString()) ?? ''),
    state: (state.get(course._id.toString()) ?? 'NONE') as LearnerCourse['state'],
  }));
}
