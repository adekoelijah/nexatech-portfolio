import mongoose, { type Types } from 'mongoose';

import { Course } from './course.model.js';

export async function getCourseInstructorId(courseId: string): Promise<string | null> {
  const course = await Course.findById(courseId).select('instructorId').lean();
  return course ? course.instructorId.toString() : null;
}

/** Courses with their outline, for screens that show a learner's enrollments. */
export function findCoursesByIds(ids: Types.ObjectId[]) {
  return Course.find({ _id: mongoose.trusted({ $in: ids }) })
    .select('slug title level instructorId modules')
    .lean();
}

/** A course in any status, for learners who enrolled before it was archived. */
export function findCourseBySlug(slug: string) {
  return Course.findOne({ slug }).select('slug title status instructorId modules').lean();
}

export function findCourseByLessonId(lessonId: string) {
  return Course.findOne({ 'modules.lessons._id': lessonId })
    .select('slug title status instructorId modules')
    .lean();
}

export function findPublishedBySlug(slug: string) {
  return Course.findOne({ slug, status: 'PUBLISHED' }).select('title price instructorId').lean();
}

export async function countEnrollment(courseId: Types.ObjectId): Promise<void> {
  await Course.updateOne({ _id: courseId }, { $inc: { 'stats.enrollments': 1 } });
}

export function listPublishedCourses() {
  return Course.find({ status: 'PUBLISHED' })
    .sort({ title: 1 })
    .select('slug title summary level format trackName price modules.lessons._id')
    .limit(200)
    .lean();
}
