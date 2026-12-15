import { COURSE_FORMATS, COURSE_LEVELS, COURSE_STATUSES, LESSON_TYPES } from '@nexatech/shared';
import { model, Schema } from 'mongoose';

import { minorAmount, schemaOptions } from '../../lib/schema.js';

const lessonSchema = new Schema({
  title: { type: String, required: true, trim: true },
  type: { type: String, enum: LESSON_TYPES, required: true },
  order: { type: Number, required: true },
  durationMin: { type: Number, min: 0, default: 0 },
  isFreePreview: { type: Boolean, default: false },
  videoId: String,
  dueAt: Date,
  required: { type: Boolean, default: true },
});

const moduleSchema = new Schema({
  title: { type: String, required: true, trim: true },
  order: { type: Number, required: true },
  lessons: { type: [lessonSchema], default: [] },
});

const priceSchema = new Schema(
  {
    ngn: minorAmount,
    usd: { ...minorAmount, required: false },
  },
  { _id: false },
);

const statsSchema = new Schema(
  {
    enrollments: { type: Number, default: 0, min: 0 },
    ratingAvg: { type: Number, default: 0, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0, min: 0 },
  },
  { _id: false },
);

const courseSchema = new Schema(
  {
    slug: { type: String, required: true, lowercase: true },
    title: { type: String, required: true, trim: true },
    summary: { type: String, required: true },
    description: { type: String, required: true },
    outcomes: { type: [String], default: [] },
    level: { type: String, enum: COURSE_LEVELS, required: true },
    format: { type: String, enum: COURSE_FORMATS, required: true },
    status: { type: String, enum: COURSE_STATUSES, required: true, default: 'DRAFT' },
    price: { type: priceSchema, required: true },
    coverUrl: String,
    trackId: { type: Schema.Types.ObjectId, ref: 'Track', required: true },
    // Copied from the track so the Atlas Search index can match on it.
    trackName: { type: String, required: true },
    instructorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    ownedByPlatform: { type: Boolean, default: false },
    modules: { type: [moduleSchema], default: [] },
    stats: { type: statsSchema, default: () => ({}) },
    publishedAt: Date,
  },
  schemaOptions,
);

courseSchema.index({ slug: 1 }, { unique: true });
courseSchema.index({ status: 1, trackId: 1, publishedAt: -1 });
courseSchema.index({ instructorId: 1, status: 1 });
// Local-development search fallback; production uses the Atlas Search index `courses_search`.
courseSchema.index({ title: 'text', summary: 'text' }, { weights: { title: 3, summary: 1 } });

export const Course = model('Course', courseSchema);
