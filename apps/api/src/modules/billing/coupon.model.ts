import { model, Schema } from 'mongoose';

import { schemaOptions } from '../../lib/schema.js';

const couponSchema = new Schema(
  {
    code: { type: String, required: true, uppercase: true, trim: true },
    percentOff: { type: Number, required: true, min: 1, max: 100 },
    maxUses: { type: Number, min: 1 },
    used: { type: Number, required: true, default: 0, min: 0 },
    expiresAt: Date,
    courseId: { type: Schema.Types.ObjectId, ref: 'Course' },
    active: { type: Boolean, required: true, default: true },
  },
  schemaOptions,
);

couponSchema.index({ code: 1 }, { unique: true });

export const Coupon = model('Coupon', couponSchema);
