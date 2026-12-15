import { model, Schema } from 'mongoose';

import { schemaOptions } from '../../lib/schema.js';

const certificateSchema = new Schema(
  {
    serial: { type: String, required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
    courseTitle: { type: String, required: true },
    learnerName: { type: String, required: true },
    pdfUrl: { type: String, required: true },
    issuedAt: { type: Date, required: true },
  },
  schemaOptions,
);

certificateSchema.index({ serial: 1 }, { unique: true });
certificateSchema.index({ userId: 1, courseId: 1 }, { unique: true });

export const Certificate = model('Certificate', certificateSchema);
