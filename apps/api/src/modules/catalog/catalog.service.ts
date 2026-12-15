import { Course } from './course.model.js';

export async function getCourseInstructorId(courseId: string): Promise<string | null> {
  const course = await Course.findById(courseId).select('instructorId').lean();
  return course ? course.instructorId.toString() : null;
}
