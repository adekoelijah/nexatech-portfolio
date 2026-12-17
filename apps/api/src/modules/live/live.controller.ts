import { objectIdSchema, raiseHandSchema, recordingSchema } from '@nexatech/shared';
import type { Request, Response } from 'express';
import { z } from 'zod';

import { AppError, unauthenticated } from '../../lib/errors.js';
import { sendData } from '../../lib/http.js';
import { readWebhook } from '../../lib/livekit.js';
import { currentUser } from '../../middleware/authenticate.js';
import { validate } from '../../middleware/validate.js';
import * as classroom from './classroom.service.js';
import { handleLiveEvent } from './webhook.service.js';

const sessionParams = z.object({ id: objectIdSchema });
const personParams = z.object({ id: objectIdSchema, userId: objectIdSchema });

const sessionId = (req: Request) => validate(sessionParams, req.params).id;

export async function get(req: Request, res: Response): Promise<void> {
  res.set('Cache-Control', 'private, no-store');
  sendData(res, await classroom.getClassroom(sessionId(req), currentUser(req)));
}

export async function token(req: Request, res: Response): Promise<void> {
  res.set('Cache-Control', 'private, no-store');
  sendData(res, await classroom.joinClass(sessionId(req), currentUser(req)));
}

export async function teaching(req: Request, res: Response): Promise<void> {
  res.set('Cache-Control', 'private, no-store');
  sendData(res, await classroom.listTeaching(currentUser(req)));
}

export async function hand(req: Request, res: Response): Promise<void> {
  const { raised } = validate(raiseHandSchema, req.body);
  await classroom.raiseHand(sessionId(req), currentUser(req), raised);
  sendData(res, null);
}

export async function lowerHands(req: Request, res: Response): Promise<void> {
  await classroom.lowerAllHands(sessionId(req), currentUser(req));
  sendData(res, null);
}

export async function mute(req: Request, res: Response): Promise<void> {
  const { id, userId } = validate(personParams, req.params);
  await classroom.muteParticipant(id, currentUser(req), userId);
  sendData(res, null);
}

export async function remove(req: Request, res: Response): Promise<void> {
  const { id, userId } = validate(personParams, req.params);
  await classroom.removeParticipant(id, currentUser(req), userId);
  sendData(res, null);
}

export async function recording(req: Request, res: Response): Promise<void> {
  const { active } = validate(recordingSchema, req.body);
  await classroom.setRecording(sessionId(req), currentUser(req), active);
  sendData(res, null);
}

export async function end(req: Request, res: Response): Promise<void> {
  await classroom.endClass(sessionId(req), currentUser(req));
  sendData(res, null);
}

/** Called by LiveKit, not by browsers: the signature is the only credential. */
export async function webhook(req: Request, res: Response): Promise<void> {
  if (!Buffer.isBuffer(req.body)) throw new AppError(400, 'BAD_REQUEST', 'Expected a webhook');
  const event = await readWebhook(req.body.toString('utf8'), req.get('authorization')).catch(
    (error: unknown) => {
      if (error instanceof AppError) throw error;
      throw unauthenticated('Invalid webhook signature');
    },
  );
  await handleLiveEvent(event);
  sendData(res, null);
}
