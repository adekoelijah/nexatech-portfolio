/** What a learner sees on a lesson page, and who is allowed to see it. */
import type { CompletionResult, LessonView, Playback } from '@nexatech/shared';
import { QUIZ_PASS_PERCENT } from '@nexatech/shared';
import mongoose from 'mongoose';

import { signedPlaybackUrl } from '../../lib/bunny.js';
import { AppError, forbidden } from '../../lib/errors.js';
import { findCourseByLessonId, findCourseBySlug } from '../catalog/index.js';
import { findCertificatesForUser } from '../certificates/index.js';
import { issueEarnedCertificates } from './completion.service.js';
import { LessonContent } from './lessonContent.model.js';
import { Note } from './note.model.js';
import { outline } from './outline.js';
import {
  completedIds,
  findActiveEnrollment,
  percentDone,
  recordCompletion,
  type CourseWithAccess,
} from './progress.service.js';
import { Submission } from './submission.model.js';

const notFound = () => new AppError(404, 'NOT_FOUND', 'Lesson not found');

export interface LessonAccess {
  course: CourseWithAccess;
  enrolled: boolean;
}

/**
 * Enrolled learners may open every lesson. Anyone signed in may open the free-preview lessons of a
 * published course. Anything else is refused, and so is a lesson that is not in this course.
 */
export async function resolveLesson(userId: string, course: CourseWithAccess, lessonId: string) {
  const entry = outline(course).find((l) => l.lesson._id.toString() === lessonId);
  if (!entry) throw notFound();
  const enrolled = (await findActiveEnrollment(userId, course._id)) !== null;
  const preview = course.status === 'PUBLISHED' && entry.lesson.isFreePreview;
  if (!enrolled && !preview) throw forbidden('Enroll in this course to open this lesson');
  return { ...entry, enrolled };
}

export async function loadCourse(slug: string): Promise<CourseWithAccess> {
  const course = await findCourseBySlug(slug);
  if (!course) throw new AppError(404, 'NOT_FOUND', 'Course not found');
  return course;
}

/**
 * The lesson to open when the learner picks a course: the first unfinished one. Someone who does
 * not have the course yet, or has not paid, starts on its free lesson.
 */
export async function resumeLesson(userId: string, slug: string): Promise<string> {
  const course = await loadCourse(slug);
  const enrollment = await findActiveEnrollment(userId, course._id);
  const lessons = outline(course);
  if (enrollment) {
    const done = completedIds(enrollment.progress);
    const next = lessons.find((l) => !done.has(l.lesson._id.toString())) ?? lessons[0];
    if (!next) throw new AppError(404, 'NOT_FOUND', 'This course has no lessons yet');
    return next.lesson._id.toString();
  }
  const free =
    course.status === 'PUBLISHED' ? lessons.find((l) => l.lesson.isFreePreview) : undefined;
  if (!free) throw forbidden('Enroll in this course to open its lessons');
  return free.lesson._id.toString();
}

export async function getLessonView(
  userId: string,
  slug: string,
  lessonId: string,
): Promise<LessonView> {
  const course = await loadCourse(slug);
  const current = await resolveLesson(userId, course, lessonId);
  const enrollment = current.enrolled ? await findActiveEnrollment(userId, course._id) : null;
  const done = completedIds(enrollment?.progress);
  const lessons = outline(course);

  const [content, note, submission, quizzes] = await Promise.all([
    LessonContent.findOne({ lessonId }).lean(),
    current.enrolled ? Note.findOne({ userId, lessonId }).select('body').lean() : null,
    current.lesson.type === 'ASSIGNMENT' && current.enrolled
      ? Submission.findOne({ userId, lessonId }).sort({ createdAt: -1 }).lean()
      : null,
    // Only the quiz lessons, and only their questions, so the outline can say "10 Qs".
    LessonContent.find({
      courseId: course._id,
      'quiz.questions.0': mongoose.trusted({ $exists: true }),
    })
      .select('lessonId quiz.questions.prompt')
      .lean(),
  ]);
  const questionCount = new Map(
    quizzes.map((q) => [q.lessonId.toString(), q.quiz?.questions.length ?? 0]),
  );
  const quiz = content?.quiz?.questions.length ? content.quiz : null;
  const best = enrollment?.progress?.lessons.find((l) => l.lessonId.toString() === lessonId);
  const index = lessons.findIndex((l) => l.lesson._id.toString() === lessonId);
  const next = lessons[index + 1]?.lesson;

  return {
    course: { slug: course.slug, title: course.title },
    lesson: {
      id: lessonId,
      title: current.lesson.title,
      type: current.lesson.type,
      moduleNumber: current.moduleNumber,
      moduleTitle: current.module.title,
      durationMin: current.lesson.durationMin ?? 0,
      dueAt: current.lesson.dueAt?.toISOString() ?? null,
      isFreePreview: current.lesson.isFreePreview ?? false,
    },
    access: current.enrolled ? 'ENROLLED' : 'PREVIEW',
    completed: done.has(lessonId),
    watchSeconds: best?.watchSeconds ?? 0,
    hasVideo: Boolean(current.lesson.videoId),
    content: {
      body: content?.body ?? '',
      // Links open in a new tab, so only web addresses are passed on.
      resources: (content?.resources ?? [])
        .filter((r) => /^https?:\/\//i.test(r.url))
        .map(({ label, url, kind }) => ({ label, url, kind })),
      quiz: quiz
        ? {
            passPercent: QUIZ_PASS_PERCENT,
            best: best?.quizScore ?? null,
            // The answers stay on the server.
            questions: quiz.questions.map((q) => ({ prompt: q.prompt, options: [...q.options] })),
          }
        : null,
    },
    note: note?.body ?? '',
    submission: submission
      ? {
          status: submission.status,
          repoUrl: submission.repoUrl,
          liveUrl: submission.liveUrl ?? null,
          feedback: submission.feedback ?? null,
          submittedAt: submission.createdAt.toISOString(),
        }
      : null,
    progress: {
      percent: percentDone(course, done),
      completed: lessons.filter((l) => done.has(l.lesson._id.toString())).length,
      total: lessons.length,
    },
    modules: [...course.modules]
      .sort((a, b) => a.order - b.order)
      .map((module, m) => ({
        id: module._id.toString(),
        number: m + 1,
        title: module.title,
        lessons: [...module.lessons]
          .sort((a, b) => a.order - b.order)
          .map((lesson) => {
            const id = lesson._id.toString();
            return {
              id,
              title: lesson.title,
              type: lesson.type,
              durationMin: lesson.durationMin ?? 0,
              dueAt: lesson.dueAt?.toISOString() ?? null,
              state:
                id === lessonId
                  ? ('CURRENT' as const)
                  : done.has(id)
                    ? ('DONE' as const)
                    : ('TODO' as const),
              locked: !current.enrolled && !lesson.isFreePreview,
              questions: questionCount.get(id) ?? null,
            };
          }),
      })),
    next: next ? { id: next._id.toString(), title: next.title } : null,
  };
}

/** Lessons the learner finishes by pressing the button. Quizzes and assignments finish themselves. */
const MANUAL_TYPES = new Set(['VIDEO', 'TEXT', 'REPLAY', 'LIVE']);

export async function completeLesson(
  userId: string,
  slug: string,
  lessonId: string,
): Promise<CompletionResult> {
  const course = await loadCourse(slug);
  const current = await resolveLesson(userId, course, lessonId);
  if (!current.enrolled) throw forbidden('Enroll in this course to save your progress');
  if (!MANUAL_TYPES.has(current.lesson.type)) {
    throw new AppError(
      409,
      'CONFLICT',
      current.lesson.type === 'QUIZ'
        ? `Score ${QUIZ_PASS_PERCENT}% or more on the quiz to complete this lesson`
        : 'Your instructor completes this lesson when they pass your work',
    );
  }
  return finishLesson(userId, course, lessonId);
}

/** Records the completion, then issues the certificate if that was the last required lesson. */
export async function finishLesson(
  userId: string,
  course: CourseWithAccess,
  lessonId: string,
): Promise<CompletionResult> {
  const percent = await recordCompletion(userId, course, lessonId);
  await issueEarnedCertificates(userId);

  const lessons = outline(course);
  const index = lessons.findIndex((l) => l.lesson._id.toString() === lessonId);
  const next = lessons[index + 1]?.lesson;
  const certificates = await findCertificatesForUser(userId);
  const earned = certificates.find((c) => c.courseId.equals(course._id));
  return {
    percent,
    next: next ? { id: next._id.toString(), title: next.title } : null,
    certificate: earned?.serial ?? null,
  };
}

export async function getPlayback(userId: string, lessonId: string): Promise<Playback> {
  const course = await findCourseByLessonId(lessonId);
  if (!course) throw notFound();
  const { lesson } = await resolveLesson(userId, course, lessonId);
  if (!lesson.videoId || (lesson.type !== 'VIDEO' && lesson.type !== 'REPLAY')) {
    throw new AppError(404, 'NOT_FOUND', 'This lesson has no video yet');
  }
  const { sources, expiresAt } = signedPlaybackUrl(lesson.videoId);
  return { sources, expiresAt: expiresAt.toISOString() };
}
