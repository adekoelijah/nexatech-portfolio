import { model, Schema } from 'mongoose';

import { schemaOptions } from '../../lib/schema.js';

/** Proof that an admin passed the second factor on one device. */
const adminSessionSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    tokenHash: { type: String, required: true },
    userAgent: { type: String, default: '' },
    ip: { type: String, default: '' },
    /** When a code was last entered. Sensitive actions need this to be recent. */
    verifiedAt: { type: Date, required: true },
    lastSeenAt: { type: Date, required: true },
    expiresAt: { type: Date, required: true },
    revokedAt: { type: Date, default: null },
  },
  schemaOptions,
);

adminSessionSchema.index({ tokenHash: 1 }, { unique: true });
adminSessionSchema.index({ userId: 1, revokedAt: 1 });
adminSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const AdminSession = model('AdminSession', adminSessionSchema);
