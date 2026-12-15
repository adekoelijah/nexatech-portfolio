import { COHORT_STATUSES } from '@nexatech/shared';
import { model, Schema } from 'mongoose';

import { schemaOptions } from '../../lib/schema.js';

const cohortSchema = new Schema(
  {
    courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
    startsAt: { type: Date, required: true },
    endsAt: { type: Date, required: true },
    capacity: { type: Number, required: true, min: 1 },
    seatsTaken: { type: Number, required: true, default: 0, min: 0 },
    status: { type: String, enum: COHORT_STATUSES, required: true, default: 'OPEN' },
  },
  schemaOptions,
);

cohortSchema.index({ courseId: 1, startsAt: 1 });

export const Cohort = model('Cohort', cohortSchema);
