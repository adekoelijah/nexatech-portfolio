import { model, Schema } from 'mongoose';

import { schemaOptions } from '../../lib/schema.js';

const attendanceSchema = new Schema(
  {
    sessionId: { type: Schema.Types.ObjectId, ref: 'LiveSession', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    joinedAt: { type: Date, required: true },
    leftAt: Date,
    minutes: { type: Number, default: 0, min: 0 },
  },
  schemaOptions,
);

attendanceSchema.index({ sessionId: 1, userId: 1 }, { unique: true });

export const Attendance = model('Attendance', attendanceSchema);
