import { ENROLLMENT_STATUSES } from '@nexatech/shared';
import { model, Schema } from 'mongoose';

import { schemaOptions } from '../../lib/schema.js';

const lessonProgressSchema = new Schema(
  {
    lessonId: { type: Schema.Types.ObjectId, required: true },
    completedAt: Date,
    watchSeconds: { type: Number, default: 0, min: 0 },
    quizScore: { type: Number, min: 0, max: 100 },
  },
  { _id: false },
);

const progressSchema = new Schema(
  {
    lessons: { type: [lessonProgressSchema], default: [] },
    percent: { type: Number, default: 0, min: 0, max: 100 },
    lastLessonId: Schema.Types.ObjectId,
  },
  { _id: false },
);

const enrollmentSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
    cohortId: { type: Schema.Types.ObjectId, ref: 'Cohort' },
    status: { type: String, enum: ENROLLMENT_STATUSES, required: true, default: 'PENDING' },
    paymentId: { type: Schema.Types.ObjectId, ref: 'Payment' },
    progress: { type: progressSchema, default: () => ({}) },
    completedAt: Date,
  },
  schemaOptions,
);

enrollmentSchema.index({ userId: 1, courseId: 1 }, { unique: true });
enrollmentSchema.index({ userId: 1, status: 1 });
enrollmentSchema.index({ courseId: 1, status: 1 });
enrollmentSchema.index({ cohortId: 1 });

export const Enrollment = model('Enrollment', enrollmentSchema);
