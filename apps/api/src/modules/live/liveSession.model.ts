import { LIVE_SESSION_STATUSES } from '@nexatech/shared';
import { model, Schema } from 'mongoose';

import { schemaOptions } from '../../lib/schema.js';

const remindersSchema = new Schema(
  {
    day: { type: Boolean, default: false },
    quarterHour: { type: Boolean, default: false },
  },
  { _id: false },
);

const liveSessionSchema = new Schema(
  {
    cohortId: { type: Schema.Types.ObjectId, ref: 'Cohort', required: true },
    courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
    instructorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true },
    startsAt: { type: Date, required: true },
    durationMin: { type: Number, required: true, min: 1 },
    roomName: { type: String, required: true },
    status: { type: String, enum: LIVE_SESSION_STATUSES, required: true, default: 'SCHEDULED' },
    /** Learners an instructor removed. They cannot rejoin this class. */
    removedUserIds: { type: [{ type: Schema.Types.ObjectId, ref: 'User' }], default: [] },
    egressId: String,
    recordingUrl: String,
    remindersSent: { type: remindersSchema, default: () => ({}) },
  },
  schemaOptions,
);

liveSessionSchema.index({ roomName: 1 }, { unique: true });
liveSessionSchema.index({ cohortId: 1, startsAt: 1 });
liveSessionSchema.index({ status: 1, startsAt: 1 });

export const LiveSession = model('LiveSession', liveSessionSchema);
