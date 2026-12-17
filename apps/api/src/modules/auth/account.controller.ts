import { changePasswordSchema, updateProfileSchema } from '@nexatech/shared';
import type { Request, Response } from 'express';
import { z } from 'zod';

import { sendData } from '../../lib/http.js';
import { currentUser } from '../../middleware/authenticate.js';
import { validate } from '../../middleware/validate.js';
import { findActiveById, updateName } from '../users/index.js';
import * as account from './account.service.js';
import { signIn } from './auth.controller.js';
import { REFRESH_COOKIE } from './cookies.js';

const sessionParams = z.object({ id: z.uuid('Unknown session') });

function refreshCookie(req: Request): string | null {
  const token: unknown = req.cookies?.[REFRESH_COOKIE];
  return typeof token === 'string' ? token : null;
}

export async function get(req: Request, res: Response): Promise<void> {
  res.set('Cache-Control', 'private, no-store');
  sendData(res, await account.getAccount(currentUser(req).id, refreshCookie(req)));
}

export async function updateProfile(req: Request, res: Response): Promise<void> {
  await updateName(currentUser(req).id, validate(updateProfileSchema, req.body).name);
  sendData(res, null);
}

export async function changePassword(req: Request, res: Response): Promise<void> {
  const input = validate(changePasswordSchema, req.body);
  const { id } = currentUser(req);
  const { persistent } = await account.changePassword(id, input, refreshCookie(req));
  const user = await findActiveById(id);
  if (user) await signIn(req, res, user, persistent);
  sendData(res, null);
}

export async function revokeOthers(req: Request, res: Response): Promise<void> {
  await account.revokeSessions(currentUser(req).id, refreshCookie(req));
  sendData(res, null);
}

export async function revokeOne(req: Request, res: Response): Promise<void> {
  const { id } = validate(sessionParams, req.params);
  await account.revokeSessions(currentUser(req).id, refreshCookie(req), id);
  sendData(res, null);
}
