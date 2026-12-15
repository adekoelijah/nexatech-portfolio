import { model, Schema } from 'mongoose';

import { DAY_SECONDS, schemaOptions } from '../../lib/schema.js';

const notificationSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, required: true },
    title: { type: String, required: true },
    link: { type: String, required: true },
    readAt: Date,
  },
  schemaOptions,
);

notificationSchema.index({ userId: 1, readAt: 1, createdAt: -1 });
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 90 * DAY_SECONDS });

export const Notification = model('Notification', notificationSchema);
