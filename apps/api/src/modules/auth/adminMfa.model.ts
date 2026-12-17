import { model, Schema } from 'mongoose';

import { schemaOptions } from '../../lib/schema.js';

const adminMfaSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    /** Encrypted. */
    secret: { type: String, required: true },
    enabledAt: Date,
    /** The last time step accepted, so a code cannot be used twice. */
    lastStep: { type: Number, default: 0 },
    recoveryHashes: { type: [String], default: [] },
    attempts: { type: Number, default: 0 },
    lockedUntil: Date,
  },
  schemaOptions,
);

adminMfaSchema.index({ userId: 1 }, { unique: true });

export const AdminMfa = model('AdminMfa', adminMfaSchema);
