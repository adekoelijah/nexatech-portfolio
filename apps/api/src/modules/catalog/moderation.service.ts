/** What administrators do with courses: review them and look them up for payments. */
import mongoose, { type Types } from 'mongoose';

import { AppError } from '../../lib/errors.js';
import { Course } from './course.model.js';

export function findCoursesForReview() {
  return Course.find({ status: 'IN_REVIEW' }).sort({ updatedAt: 1 }).limit(100).lean();
}

export const countCoursesInReview = () => Course.countDocuments({ status: 'IN_REVIEW' });

/** Both moves start from IN_REVIEW, so two admins cannot decide the same course twice. */
async function decide(courseId: string, changes: Record<string, unknown>) {
  const course = await Course.findOneAndUpdate(
    { _id: courseId, status: 'IN_REVIEW' },
    { $set: changes },
    { returnDocument: 'after' },
  ).lean();
  if (!course) throw new AppError(409, 'CONFLICT', 'This course is no longer waiting for review');
  return course;
}

export const publishCourse = (courseId: string) =>
  decide(courseId, { status: 'PUBLISHED', publishedAt: new Date() });

export const returnCourse = (courseId: string) => decide(courseId, { status: 'DRAFT' });

export function findSellableCourses() {
  return Course.find({ status: 'PUBLISHED', 'price.ngn': mongoose.trusted({ $gt: 0 }) })
    .sort({ title: 1 })
    .select('title price')
    .lean();
}

export function findSaleTerms(courseId: string) {
  return Course.findOne({ _id: courseId, status: 'PUBLISHED' })
    .select('title price instructorId ownedByPlatform')
    .lean();
}

export async function findCourseTitles(ids: Types.ObjectId[]): Promise<Map<string, string>> {
  const courses = await Course.find({ _id: mongoose.trusted({ $in: ids }) })
    .select('title')
    .lean();
  return new Map(courses.map((course) => [course._id.toString(), course.title]));
}
