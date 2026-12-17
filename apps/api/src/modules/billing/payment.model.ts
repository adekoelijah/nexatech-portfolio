import { CURRENCIES, LEDGER_TYPES, PAYMENT_PROVIDERS, PAYMENT_STATUSES } from '@nexatech/shared';
import { model, Schema } from 'mongoose';

import { minorAmount, schemaOptions } from '../../lib/schema.js';

const couponSnapshotSchema = new Schema(
  {
    code: { type: String, required: true },
    percentOff: { type: Number, required: true, min: 0, max: 100 },
  },
  { _id: false },
);

const splitSchema = new Schema(
  {
    instructorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    // Absent for a bank transfer: the platform holds the money and owes the instructor.
    subaccount: String,
    commissionBps: { type: Number, required: true, min: 0, max: 10_000 },
  },
  { _id: false },
);

const ledgerEntrySchema = new Schema(
  {
    type: { type: String, enum: LEDGER_TYPES, required: true },
    // Refunds are recorded as a positive amount; `type` carries the direction.
    amount: minorAmount,
    party: { type: String, required: true },
  },
  { _id: false },
);

const paymentSchema = new Schema(
  {
    reference: { type: String, required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
    cohortId: { type: Schema.Types.ObjectId, ref: 'Cohort' },
    provider: { type: String, enum: PAYMENT_PROVIDERS, required: true },
    amount: minorAmount,
    currency: { type: String, enum: CURRENCIES, required: true },
    status: { type: String, enum: PAYMENT_STATUSES, required: true, default: 'PENDING' },
    coupon: couponSnapshotSchema,
    split: splitSchema,
    ledger: { type: [ledgerEntrySchema], default: [] },
    providerData: Schema.Types.Mixed,
    paidAt: Date,
    refundedAt: Date,
  },
  schemaOptions,
);

paymentSchema.index({ reference: 1 }, { unique: true });
paymentSchema.index({ userId: 1, createdAt: -1 });
paymentSchema.index({ status: 1, paidAt: -1 });
paymentSchema.index({ 'split.instructorId': 1, status: 1, paidAt: -1 });

export const Payment = model('Payment', paymentSchema);
