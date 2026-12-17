/** Which lessons a learner has finished, and how far through the course that puts them. */
import mongoose, { Types } from 'mongoose';

import { AppError, forbidden } from '../../lib/errors.js';
import type { findCourseBySlug } from '../catalog/index.js';
import { Enrollment } from './enrollment.model.js';
import { outline, type OutlineCourse } from './outline.js';

export type CourseWithAccess = NonNullable<Awaited<ReturnType<typeof findCourseBySlug>>>;

/** The least a function here needs to know about a course. */
export type CourseRef = OutlineCourse & { _id: Types.ObjectId };

/** The learner's live enrollment in a course. Refunded or pending ones do not count. */
export function findActiveEnrollment(userId: string, courseId: Types.ObjectId) {
  return Enrollment.findOne({
    userId,
    courseId,
    status: mongoose.trusted({ $in: ['ACTIVE', 'COMPLETED'] }),
  })
    .select('progress')
    .lean();
}

export function percentDone(course: OutlineCourse, done: Set<string>): number {
  const lessons = outline(course);
  if (lessons.length === 0) return 0;
  const finished = lessons.filter(({ lesson }) => done.has(lesson._id.toString())).length;
  return Math.round((finished / lessons.length) * 100);
}

export function completedIds(
  progress: { lessons: { lessonId: Types.ObjectId; completedAt?: Date | null }[] } | undefined,
): Set<string> {
  return new Set(
    (progress?.lessons ?? []).filter((l) => l.completedAt).map((l) => l.lessonId.toString()),
  );
}

/** Keeps the furthest point reached in a video, so the learner can pick up where they stopped. */
export async function recordWatch(
  userId: string,
  course: CourseRef,
  lessonId: string,
  watchSeconds: number,
): Promise<void> {
  const enrollment = await findActiveEnrollment(userId, course._id);
  if (!enrollment) throw forbidden('Enroll in this course to save your progress');
  const lesson = outline(course).find((l) => l.lesson._id.toString() === lessonId)?.lesson;
  if (!lesson) throw new AppError(404, 'NOT_FOUND', 'Lesson not found');

  // A learner cannot have watched far more than the video is long.
  const cap = Math.max(lesson.durationMin * 60 * 2, 3600);
  const id = new Types.ObjectId(lessonId);
  await ensureEntry(enrollment._id, id);
  await Enrollment.updateOne(
    { _id: enrollment._id },
    {
      $max: { 'progress.lessons.$[l].watchSeconds': Math.min(watchSeconds, cap) },
      $set: { 'progress.lastLessonId': id },
    },
    { arrayFilters: [{ 'l.lessonId': id }] },
  );
}

/** Adds the lesson to the learner's progress once, even when two requests arrive together. */
async function ensureEntry(enrollmentId: Types.ObjectId, lessonId: Types.ObjectId): Promise<void> {
  await Enrollment.updateOne(
    { _id: enrollmentId, 'progress.lessons.lessonId': mongoose.trusted({ $ne: lessonId }) },
    { $push: { 'progress.lessons': { lessonId } } },
  );
}

/**
 * Marks a lesson finished and updates the course percentage. Safe to repeat: the first completion
 * time is kept. The caller has already checked that the lesson may be completed this way.
 */
export async function recordCompletion(
  userId: string,
  course: CourseRef,
  lessonId: string,
): Promise<number> {
  const enrollment = await findActiveEnrollment(userId, course._id);
  if (!enrollment) throw forbidden('Enroll in this course to save your progress');

  const id = new Types.ObjectId(lessonId);
  await ensureEntry(enrollment._id, id);
  await Enrollment.updateOne(
    { _id: enrollment._id },
    { $set: { 'progress.lessons.$[l].completedAt': new Date(), 'progress.lastLessonId': id } },
    { arrayFilters: [{ 'l.lessonId': id, 'l.completedAt': mongoose.trusted({ $exists: false }) }] },
  );

  const fresh = await findActiveEnrollment(userId, course._id);
  const percent = percentDone(course, completedIds(fresh?.progress));
  await Enrollment.updateOne({ _id: enrollment._id }, { $set: { 'progress.percent': percent } });
  return percent;
}

/** Records the best quiz score, whatever the attempt. */
export async function recordQuizScore(
  userId: string,
  course: CourseRef,
  lessonId: string,
  score: number,
): Promise<void> {
  const enrollment = await findActiveEnrollment(userId, course._id);
  if (!enrollment) throw forbidden('Enroll in this course to take the quiz');
  const id = new Types.ObjectId(lessonId);
  await ensureEntry(enrollment._id, id);
  await Enrollment.updateOne(
    { _id: enrollment._id },
    { $max: { 'progress.lessons.$[l].quizScore': score } },
    { arrayFilters: [{ 'l.lessonId': id }] },
  );
}
