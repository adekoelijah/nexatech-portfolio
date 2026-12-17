/** A learner's private notes on a lesson. */
import { AppError, forbidden } from '../../lib/errors.js';
import { findCourseByLessonId } from '../catalog/index.js';
import { resolveLesson } from './lesson.service.js';
import { Note } from './note.model.js';

export async function saveNote(userId: string, lessonId: string, body: string): Promise<void> {
  const course = await findCourseByLessonId(lessonId);
  if (!course) throw new AppError(404, 'NOT_FOUND', 'Lesson not found');
  const current = await resolveLesson(userId, course, lessonId);
  if (!current.enrolled) throw forbidden('Enroll in this course to keep notes');

  // One note per learner and lesson. Saving the same text twice changes nothing.
  await Note.updateOne(
    { userId, lessonId },
    { $set: { body, courseId: course._id } },
    { upsert: true },
  );
}
