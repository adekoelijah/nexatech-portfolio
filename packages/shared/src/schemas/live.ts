import { z } from 'zod';

import { LIVE_SESSION_STATUSES } from '../enums.js';
import { objectIdSchema } from './common.js';

const date = z.iso.datetime();

/** Whether the classroom can be entered right now. */
export const CLASS_STATES = ['TOO_EARLY', 'OPEN', 'ENDED', 'CANCELLED'] as const;

export const classroomSchema = z.object({
  id: objectIdSchema,
  title: z.string(),
  courseTitle: z.string(),
  courseSlug: z.string(),
  instructorId: objectIdSchema,
  instructorName: z.string(),
  startsAt: date,
  durationMin: z.number(),
  opensAt: date,
  status: z.enum(LIVE_SESSION_STATUSES),
  state: z.enum(CLASS_STATES),
  isHost: z.boolean(),
  /** An instructor removed this learner from the class. */
  removed: z.boolean(),
  /** False when the server has no video service configured. */
  available: z.boolean(),
  recordingAvailable: z.boolean(),
});
export type Classroom = z.infer<typeof classroomSchema>;

export const classTokenSchema = z.object({ url: z.string(), token: z.string() });
export type ClassToken = z.infer<typeof classTokenSchema>;

export const raiseHandSchema = z.strictObject({ raised: z.boolean() });
export type RaiseHandInput = z.infer<typeof raiseHandSchema>;

export const recordingSchema = z.strictObject({ active: z.boolean() });
export type RecordingInput = z.infer<typeof recordingSchema>;

export const teachingSchema = z.array(
  z.object({
    id: objectIdSchema,
    title: z.string(),
    courseTitle: z.string(),
    startsAt: date,
    durationMin: z.number(),
  }),
);
export type TeachingSession = z.infer<typeof teachingSchema>[number];

/** A chat line as it travels between browsers. The sender comes from the connection, not from here. */
export const chatMessageSchema = z.object({
  id: z.string().max(64),
  text: z.string().trim().min(1).max(500),
});
export type ChatPayload = z.infer<typeof chatMessageSchema>;
