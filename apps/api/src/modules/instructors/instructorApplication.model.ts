import { APPLICATION_STATUSES } from '@nexatech/shared';
import { model, Schema } from 'mongoose';

import { schemaOptions } from '../../lib/schema.js';

/** Only the last four digits of the account number are ever stored. */
const bankSchema = new Schema(
  {
    code: { type: String, required: true },
    name: { type: String, required: true },
    last4: { type: String, required: true, match: /^\d{4}$/ },
    accountName: { type: String, required: true },
  },
  { _id: false },
);

const instructorApplicationSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    headline: { type: String, required: true },
    bio: { type: String, required: true },
    portfolioUrl: { type: String, required: true },
    topics: { type: [String], default: [] },
    courseIdea: { type: String, required: true },
    sampleVideoUrl: { type: String, required: true },
    bank: { type: bankSchema, required: true },
    status: { type: String, enum: APPLICATION_STATUSES, required: true, default: 'PENDING' },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: Date,
  },
  schemaOptions,
);

instructorApplicationSchema.index({ userId: 1 }, { unique: true });
instructorApplicationSchema.index({ status: 1, createdAt: 1 });

export const InstructorApplication = model('InstructorApplication', instructorApplicationSchema);
