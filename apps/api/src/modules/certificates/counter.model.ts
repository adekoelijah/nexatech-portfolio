import { model, Schema } from 'mongoose';

import { schemaOptions } from '../../lib/schema.js';

/** Sequence numbers, e.g. `_id: 'certificate-2026'`. Incremented atomically with upsert. */
const counterSchema = new Schema(
  {
    _id: { type: String, required: true },
    seq: { type: Number, required: true, default: 0 },
  },
  schemaOptions,
);

export const Counter = model('Counter', counterSchema);
