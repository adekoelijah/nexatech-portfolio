import { Router, type Request } from 'express';

import { authenticate } from '../../middleware/authenticate.js';
import { rateLimit } from '../../middleware/rateLimit.js';
import { requireRole } from '../../middleware/requireRole.js';
import * as c from './studio.controller.js';

/** The instructor's workspace. Every function behind it also checks who owns what. */
export function createStudioRouter(): Router {
  const router = Router();
  const write = rateLimit({
    name: 'studio-write',
    limit: 60,
    window: '1 m',
    key: (req: Request) => req.user?.id ?? '',
  });

  router.use(authenticate, requireRole('INSTRUCTOR'));
  router.get('/overview', c.overview);
  router.get('/earnings', c.earnings);
  router.get('/learners', c.learners);
  router.get('/tracks', c.tracks);

  router.get('/courses', c.courses);
  router.post('/courses', write, c.createCourse);
  router.get('/courses/:id', c.course);
  router.patch('/courses/:id', write, c.updateCourse);
  router.put('/courses/:id/outline', write, c.saveOutline);
  router.post('/courses/:id/submit', write, c.submitCourse);
  router.post('/courses/:id/withdraw', write, c.withdrawCourse);
  router.delete('/courses/:id', write, c.deleteCourse);

  router.get('/sessions', c.sessions);
  router.post('/sessions', write, c.schedule);
  router.delete('/sessions/:id', write, c.cancel);

  router.get('/submissions', c.submissions);
  router.post('/submissions/:id/grade', write, c.grade);

  return router;
}
