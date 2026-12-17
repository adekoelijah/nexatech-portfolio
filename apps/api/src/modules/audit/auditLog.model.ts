import { model, Schema } from 'mongoose';

const auditLogSchema = new Schema(
  {
    /** Position in the chain. Unique, so two writers cannot both extend the same entry. */
    seq: { type: Number, required: true },
    actorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    action: { type: String, required: true },
    targetKind: { type: String, required: true },
    targetId: { type: String, required: true },
    detail: { type: String, default: '' },
    ip: { type: String, default: '' },
    userAgent: { type: String, default: '' },
    at: { type: Date, required: true },
    prevHash: { type: String, default: '' },
    hash: { type: String, required: true },
  },
  { versionKey: false, strict: true },
);

auditLogSchema.index({ seq: 1 }, { unique: true });
auditLogSchema.index({ actorId: 1, seq: -1 });

/* Append-only: the application has no way to change or remove an entry. */
const refuse = () => {
  throw new Error('The audit log is append-only');
};
auditLogSchema.pre(
  ['updateOne', 'updateMany', 'findOneAndUpdate', 'findOneAndReplace', 'replaceOne'],
  refuse,
);
auditLogSchema.pre(['deleteOne', 'deleteMany', 'findOneAndDelete'], refuse);
auditLogSchema.pre('save', function () {
  if (!this.isNew) refuse();
});

export const AuditLog = model('AuditLog', auditLogSchema);
