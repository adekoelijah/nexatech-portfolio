import { PAYMENT_PROVIDERS } from '@nexatech/shared';
import { model, Schema } from 'mongoose';

import { DAY_SECONDS, schemaOptions } from '../../lib/schema.js';

const webhookEventSchema = new Schema(
  {
    provider: { type: String, enum: PAYMENT_PROVIDERS, required: true },
    eventId: { type: String, required: true },
    type: { type: String, required: true },
    receivedAt: { type: Date, required: true, default: Date.now },
  },
  schemaOptions,
);

webhookEventSchema.index({ provider: 1, eventId: 1 }, { unique: true });
webhookEventSchema.index({ receivedAt: 1 }, { expireAfterSeconds: 30 * DAY_SECONDS });

export const WebhookEvent = model('WebhookEvent', webhookEventSchema);
