import { Router } from 'express';

import { authenticate } from '../../middleware/authenticate.js';
import { rateLimit } from '../../middleware/rateLimit.js';
import * as controller from './learning.controller.js';

export function createLearningRouter(): Router {
  const router = Router();
  const writeLimit = rateLimit({ name: 'learning-write', limit: 30, window: '15 m' });
  // The player reports progress every 15 seconds and saves notes as the learner types.
  const progressLimit = rateLimit({ name: 'learning-progress', limit: 20, window: '1 m' });
  const noteLimit = rateLimit({ name: 'learning-note', limit: 40, window: '1 m' });
  const completeLimit = rateLimit({ name: 'learning-complete', limit: 60, window: '15 m' });
  const quizLimit = rateLimit({ name: 'learning-quiz', limit: 15, window: '15 m' });

  router.use(authenticate);
  router.get('/dashboard', controller.getDashboard);
  router.get('/courses', controller.listCourses);
  router.post('/enrollments', writeLimit, controller.enroll);
  router.post('/submissions', writeLimit, controller.submit);
  router.post('/notifications/read', writeLimit, controller.readNotifications);

  router.get('/courses/:slug/resume', controller.resume);
  router.get('/courses/:slug/lessons/:lessonId', controller.getLesson);
  router.post(
    '/courses/:slug/lessons/:lessonId/complete',
    completeLimit,
    controller.completeLesson,
  );
  router.put('/courses/:slug/lessons/:lessonId/progress', progressLimit, controller.watch);
  router.get('/lessons/:lessonId/playback', controller.playback);
  router.put('/lessons/:lessonId/note', noteLimit, controller.note);
  router.post('/lessons/:lessonId/quiz', quizLimit, controller.quiz);

  return router;
}
