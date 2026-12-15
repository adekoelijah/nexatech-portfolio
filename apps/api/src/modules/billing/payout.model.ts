import { CURRENCIES, PAYOUT_STATUSES } from '@nexatech/shared';
import { model, Schema } from 'mongoose';

import { minorAmount, schemaOptions } from '../../lib/schema.js';

const payoutSchema = new Schema(
  {
    instructorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    amount: minorAmount,
    currency: { type: String, enum: CURRENCIES, required: true },
    reference: { type: String, required: true },
    status: { type: String, enum: PAYOUT_STATUSES, required: true },
    settledAt: Date,
  },
  schemaOptions,
);

payoutSchema.index({ reference: 1 }, { unique: true });
payoutSchema.index({ instructorId: 1, settledAt: -1 });

export const Payout = model('Payout', payoutSchema);
