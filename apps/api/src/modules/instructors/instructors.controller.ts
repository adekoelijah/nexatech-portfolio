import { teachApplicationSchema } from '@nexatech/shared';
import type { Request, Response } from 'express';

import { sendData } from '../../lib/http.js';
import { currentUser } from '../../middleware/authenticate.js';
import { validate } from '../../middleware/validate.js';
import * as applications from './application.service.js';

export async function status(req: Request, res: Response): Promise<void> {
  sendData(res, await applications.getApplicationStatus(currentUser(req).id));
}

export async function apply(req: Request, res: Response): Promise<void> {
  const input = validate(teachApplicationSchema, req.body);
  sendData(res, await applications.submitApplication(currentUser(req).id, input), 201);
}
