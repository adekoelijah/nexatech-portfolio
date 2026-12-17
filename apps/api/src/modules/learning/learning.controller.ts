import {
  enrollFreeSchema,
  objectIdSchema,
  saveNoteSchema,
  submitAssignmentSchema,
  submitQuizSchema,
  watchProgressSchema,
} from '@nexatech/shared';
import type { Request, Response } from 'express';
import { z } from 'zod';

import { sendData } from '../../lib/http.js';
import { currentUser } from '../../middleware/authenticate.js';
import { validate } from '../../middleware/validate.js';
import * as dashboard from './dashboard.service.js';
import * as enrollments from './enrollment.service.js';
import * as lessons from './lesson.service.js';
import { saveNote } from './note.service.js';
import { recordWatch } from './progress.service.js';
import { submitQuiz } from './quiz.service.js';

const slugParam = z.string().regex(/^[a-z0-9-]{1,120}$/, 'Unknown course');
const lessonParams = z.object({ slug: slugParam, lessonId: objectIdSchema });
const lessonIdParams = z.object({ lessonId: objectIdSchema });

export async function getDashboard(req: Request, res: Response): Promise<void> {
  res.set('Cache-Control', 'private, no-store');
  sendData(res, await dashboard.getDashboard(currentUser(req).id));
}

export async function listCourses(req: Request, res: Response): Promise<void> {
  res.set('Cache-Control', 'private, no-store');
  sendData(res, await enrollments.listCourses(currentUser(req).id));
}

export async function enroll(req: Request, res: Response): Promise<void> {
  const { courseSlug } = validate(enrollFreeSchema, req.body);
  await enrollments.enrollFree(currentUser(req).id, courseSlug);
  sendData(res, null, 201);
}

export async function submit(req: Request, res: Response): Promise<void> {
  await enrollments.submitAssignment(
    currentUser(req).id,
    validate(submitAssignmentSchema, req.body),
  );
  sendData(res, null, 201);
}

export async function readNotifications(req: Request, res: Response): Promise<void> {
  await dashboard.markNotificationsRead(currentUser(req).id);
  sendData(res, null);
}

export async function resume(req: Request, res: Response): Promise<void> {
  const slug = validate(slugParam, req.params.slug);
  res.set('Cache-Control', 'private, no-store');
  sendData(res, { lessonId: await lessons.resumeLesson(currentUser(req).id, slug) });
}

export async function getLesson(req: Request, res: Response): Promise<void> {
  const { slug, lessonId } = validate(lessonParams, req.params);
  res.set('Cache-Control', 'private, no-store');
  sendData(res, await lessons.getLessonView(currentUser(req).id, slug, lessonId));
}

export async function completeLesson(req: Request, res: Response): Promise<void> {
  const { slug, lessonId } = validate(lessonParams, req.params);
  sendData(res, await lessons.completeLesson(currentUser(req).id, slug, lessonId));
}

export async function playback(req: Request, res: Response): Promise<void> {
  const { lessonId } = validate(lessonIdParams, req.params);
  // Signed links are per learner and short-lived, so they must never be cached or shared.
  res.set('Cache-Control', 'private, no-store');
  sendData(res, await lessons.getPlayback(currentUser(req).id, lessonId));
}

export async function watch(req: Request, res: Response): Promise<void> {
  const { slug, lessonId } = validate(lessonParams, req.params);
  const { watchSeconds } = validate(watchProgressSchema, req.body);
  const user = currentUser(req).id;
  await recordWatch(user, await lessons.loadCourse(slug), lessonId, watchSeconds);
  sendData(res, null);
}

export async function note(req: Request, res: Response): Promise<void> {
  const { lessonId } = validate(lessonIdParams, req.params);
  const { body } = validate(saveNoteSchema, req.body);
  await saveNote(currentUser(req).id, lessonId, body);
  sendData(res, null);
}

export async function quiz(req: Request, res: Response): Promise<void> {
  const { lessonId } = validate(lessonIdParams, req.params);
  const { answers } = validate(submitQuizSchema, req.body);
  sendData(res, await submitQuiz(currentUser(req).id, lessonId, answers));
}
