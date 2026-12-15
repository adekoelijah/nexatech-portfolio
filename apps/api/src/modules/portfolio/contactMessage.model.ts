import { CONTACT_KINDS } from '@nexatech/shared';
import { model, Schema } from 'mongoose';

import { schemaOptions } from '../../lib/schema.js';

const contactMessageSchema = new Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, lowercase: true },
    kind: { type: String, enum: CONTACT_KINDS, required: true },
    budget: String,
    message: { type: String, required: true, maxlength: 5000 },
    ip: { type: String, required: true },
  },
  schemaOptions,
);

contactMessageSchema.index({ createdAt: -1 });

export const ContactMessage = model('ContactMessage', contactMessageSchema);
