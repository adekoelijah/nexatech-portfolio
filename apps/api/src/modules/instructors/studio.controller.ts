import {
  courseDetailsSchema,
  gradeSchema,
  objectIdSchema,
  outlineSchema,
  scheduleSessionSchema,
} from '@nexatech/shared';
import type { Request, Response } from 'express';
import { z } from 'zod';

import { sendData } from '../../lib/http.js';
import { currentUser } from '../../middleware/authenticate.js';
import { validate } from '../../middleware/validate.js';
import * as catalog from '../catalog/index.js';
import * as studio from './studio.service.js';

const idParams = z.object({ id: objectIdSchema });
const idOf = (req: Request) => validate(idParams, req.params).id;
const me = (req: Request) => currentUser(req).id;

function send(res: Response, data: unknown, status = 200): void {
  res.set('Cache-Control', 'private, no-store');
  sendData(res, data, status);
}

export async function overview(req: Request, res: Response) {
  send(res, await studio.getOverview(me(req)));
}
export async function earnings(req: Request, res: Response) {
  send(res, await studio.getEarnings(me(req)));
}
export async function learners(req: Request, res: Response) {
  send(res, await studio.listLearners(me(req)));
}
export async function tracks(_req: Request, res: Response) {
  send(res, await catalog.listTracks());
}

export async function courses(req: Request, res: Response) {
  send(res, await studio.listCourses(me(req)));
}
export async function course(req: Request, res: Response) {
  send(res, await studio.getCourse(idOf(req), me(req)));
}
export async function createCourse(req: Request, res: Response) {
  const input = validate(courseDetailsSchema, req.body);
  send(res, { id: await catalog.createCourse(me(req), input) }, 201);
}
export async function updateCourse(req: Request, res: Response) {
  await catalog.updateCourseDetails(idOf(req), me(req), validate(courseDetailsSchema, req.body));
  send(res, null);
}
export async function saveOutline(req: Request, res: Response) {
  await catalog.saveOutline(idOf(req), me(req), validate(outlineSchema, req.body));
  send(res, null);
}
export async function submitCourse(req: Request, res: Response) {
  await catalog.submitForReview(idOf(req), me(req));
  send(res, null);
}
export async function withdrawCourse(req: Request, res: Response) {
  await catalog.withdrawFromReview(idOf(req), me(req));
  send(res, null);
}
export async function deleteCourse(req: Request, res: Response) {
  await catalog.deleteDraft(idOf(req), me(req));
  send(res, null);
}

export async function sessions(req: Request, res: Response) {
  send(res, await studio.listSessions(me(req)));
}
export async function schedule(req: Request, res: Response) {
  const input = validate(scheduleSessionSchema, req.body);
  send(res, { id: await studio.scheduleSession(me(req), input) }, 201);
}
export async function cancel(req: Request, res: Response) {
  await studio.cancelSession(idOf(req), me(req));
  send(res, null);
}

export async function submissions(req: Request, res: Response) {
  send(res, await studio.listSubmissions(me(req)));
}
export async function grade(req: Request, res: Response) {
  await studio.gradeSubmission(idOf(req), me(req), validate(gradeSchema, req.body));
  send(res, null);
}
