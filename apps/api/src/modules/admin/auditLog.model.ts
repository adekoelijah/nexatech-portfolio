import { model, Schema } from 'mongoose';

import { schemaOptions } from '../../lib/schema.js';

const targetSchema = new Schema(
  {
    kind: { type: String, required: true },
    id: { type: Schema.Types.ObjectId, required: true },
  },
  { _id: false },
);

const auditLogSchema = new Schema(
  {
    actorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    action: { type: String, required: true },
    target: { type: targetSchema, required: true },
    meta: Schema.Types.Mixed,
  },
  schemaOptions,
);

auditLogSchema.index({ actorId: 1, createdAt: -1 });
auditLogSchema.index({ 'target.kind': 1, 'target.id': 1 });

export const AuditLog = model('AuditLog', auditLogSchema);
