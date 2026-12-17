import { RESOURCE_KINDS } from '@nexatech/shared';
import { model, Schema } from 'mongoose';

import { schemaOptions } from '../../lib/schema.js';

const resourceSchema = new Schema(
  {
    label: { type: String, required: true },
    url: { type: String, required: true },
    kind: { type: String, enum: RESOURCE_KINDS, required: true },
  },
  { _id: false },
);

const questionSchema = new Schema(
  {
    prompt: { type: String, required: true },
    options: { type: [String], required: true },
    answerIndex: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const quizSchema = new Schema(
  { questions: { type: [questionSchema], default: [] } },
  { _id: false },
);

const lessonContentSchema = new Schema(
  {
    courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
    lessonId: { type: Schema.Types.ObjectId, required: true },
    body: { type: String, default: '' },
    resources: { type: [resourceSchema], default: [] },
    quiz: quizSchema,
  },
  schemaOptions,
);

lessonContentSchema.index({ lessonId: 1 }, { unique: true });
lessonContentSchema.index({ courseId: 1 });

export const LessonContent = model('LessonContent', lessonContentSchema);
