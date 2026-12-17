import type { LearnerCourse, SubmitAssignmentInput } from '@nexatech/shared';
import mongoose from 'mongoose';

import { AppError, forbidden } from '../../lib/errors.js';
import {
  countEnrollment,
  findCoursesByIds,
  findPublishedBySlug,
  listPublishedCourses,
} from '../catalog/index.js';
import { Enrollment } from './enrollment.model.js';
import { Submission } from './submission.model.js';

/** Enrols a learner in a free course. The price is read from the database, never from the client. */
export async function enrollFree(userId: string, courseSlug: string): Promise<void> {
  const course = await findPublishedBySlug(courseSlug);
  if (!course) throw new AppError(404, 'NOT_FOUND', 'This course is not open for enrollment yet');
  if (course.price.ngn > 0) {
    throw forbidden('This is a paid course. Online payment is not open yet.');
  }
  // Upsert, so pressing the button twice changes nothing.
  const result = await Enrollment.updateOne(
    { userId, courseId: course._id },
    { $setOnInsert: { status: 'ACTIVE' } },
    { upsert: true },
  );
  if (result.upsertedCount === 1) await countEnrollment(course._id);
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
    Enrollment.find({ userId, status: mongoose.trusted({ $in: ['ACTIVE', 'COMPLETED'] }) })
      .select('courseId')
      .lean(),
  ]);
  const mine = new Set(enrollments.map((e) => e.courseId.toString()));
  return courses.map((course) => ({
    slug: course.slug,
    title: course.title,
    summary: course.summary,
    level: course.level,
    format: course.format,
    track: course.trackName,
    lessons: course.modules.reduce((sum, module) => sum + module.lessons.length, 0),
    price: (course.price?.ngn ?? 0) / 100,
    enrolled: mine.has(course._id.toString()),
  }));
}
