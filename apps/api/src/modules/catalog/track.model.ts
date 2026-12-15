import { model, Schema } from 'mongoose';

import { schemaOptions } from '../../lib/schema.js';

const trackSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, lowercase: true },
    order: { type: Number, required: true, default: 0 },
  },
  schemaOptions,
);

trackSchema.index({ slug: 1 }, { unique: true });

export const Track = model('Track', trackSchema);
