import { COURSE_LEVELS } from '@nexatech/shared';
import { model, Schema } from 'mongoose';

import { schemaOptions } from '../../lib/schema.js';

const certificateSchema = new Schema(
  {
    serial: { type: String, required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
    courseTitle: { type: String, required: true },
    // Copied when issued: a certificate does not change when an account or a course does.
    learnerName: { type: String, required: true },
    level: { type: String, enum: COURSE_LEVELS, required: true },
    instructorName: { type: String, required: true },
    lessonCount: { type: Number, required: true },
    hours: { type: Number, required: true },
    issuedAt: { type: Date, required: true },
    revokedAt: { type: Date, default: null },
  },
  schemaOptions,
);

certificateSchema.index({ serial: 1 }, { unique: true });
certificateSchema.index({ userId: 1, courseId: 1 }, { unique: true });

export const Certificate = model('Certificate', certificateSchema);
