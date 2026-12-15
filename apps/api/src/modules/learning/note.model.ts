import { model, Schema } from 'mongoose';

import { schemaOptions } from '../../lib/schema.js';

const noteSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    lessonId: { type: Schema.Types.ObjectId, required: true },
    courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
    body: { type: String, default: '', maxlength: 20_000 },
  },
  schemaOptions,
);

noteSchema.index({ userId: 1, lessonId: 1 }, { unique: true });

export const Note = model('Note', noteSchema);
