/** Marking quizzes. The answers never leave the server. */
import { QUIZ_PASS_PERCENT, type QuizResult } from '@nexatech/shared';

import { AppError, forbidden } from '../../lib/errors.js';
import { findCourseByLessonId } from '../catalog/index.js';
import { finishLesson, resolveLesson } from './lesson.service.js';
import { LessonContent } from './lessonContent.model.js';
import { recordQuizScore } from './progress.service.js';

export async function submitQuiz(
  userId: string,
  lessonId: string,
  answers: number[],
): Promise<QuizResult> {
  const course = await findCourseByLessonId(lessonId);
  if (!course) throw new AppError(404, 'NOT_FOUND', 'Quiz not found');
  const current = await resolveLesson(userId, course, lessonId);
  if (!current.enrolled) throw forbidden('Enroll in this course to take the quiz');
  if (current.lesson.type !== 'QUIZ') throw new AppError(404, 'NOT_FOUND', 'Quiz not found');

  const questions = (await LessonContent.findOne({ lessonId }).lean())?.quiz?.questions ?? [];
  if (questions.length === 0)
    throw new AppError(404, 'NOT_FOUND', 'This quiz has no questions yet');
  if (answers.length !== questions.length) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Answer every question before you submit');
  }
  if (answers.some((a, i) => a >= (questions[i]?.options.length ?? 0))) {
    throw new AppError(400, 'VALIDATION_ERROR', 'One of the answers is not an option');
  }

  const results = questions.map((q, i) => answers[i] === q.answerIndex);
  const correct = results.filter(Boolean).length;
  const score = Math.round((correct / questions.length) * 100);
  const passed = score >= QUIZ_PASS_PERCENT;

  await recordQuizScore(userId, course, lessonId, score);
  const completion = passed ? await finishLesson(userId, course, lessonId) : null;
  return { score, passed, correct, total: questions.length, results, completion };
}
