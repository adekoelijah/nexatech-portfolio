import { objectIdSchema } from '@nexatech/shared';
import type { RequestHandler } from 'express';
import { z } from 'zod';

import { AppError, forbidden } from '../lib/errors.js';
import { getCourseInstructorId } from '../modules/catalog/index.js';
import { hasCourseAccess } from '../modules/learning/index.js';
import { currentUser } from './authenticate.js';
import { validate } from './validate.js';

/**
 * Mount after `authenticate`. Allows an enrolled learner, the course's instructor or an admin.
 * `courseIdParam` names the route parameter holding the course id.
 */
export function requireEnrollment(courseIdParam: string): RequestHandler {
  const paramsSchema = z.object({ [courseIdParam]: objectIdSchema });

  return async (req, _res, next) => {
    const user = currentUser(req);
    const courseId = validate(paramsSchema, req.params)[courseIdParam] as string;

    if (user.role !== 'ADMIN') {
      const instructorId = await getCourseInstructorId(courseId);
      if (!instructorId) throw new AppError(404, 'NOT_FOUND', 'Course not found');
      if (instructorId !== user.id && !(await hasCourseAccess(user.id, courseId))) {
        throw forbidden('Enroll in this course to continue');
      }
    }
    next();
  };
}
