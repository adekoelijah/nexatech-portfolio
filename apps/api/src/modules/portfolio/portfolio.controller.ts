import { contactSchema } from '@nexatech/shared';
import type { Request, Response } from 'express';

import { sendData } from '../../lib/http.js';
import { validate } from '../../middleware/validate.js';
import * as portfolio from './portfolio.service.js';

export async function contact(req: Request, res: Response): Promise<void> {
  await portfolio.submitContact(validate(contactSchema, req.body), req.ip ?? 'unknown');
  sendData(res, null, 201);
}
