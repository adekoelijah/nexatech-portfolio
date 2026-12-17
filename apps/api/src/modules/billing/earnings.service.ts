import { Types } from 'mongoose';

import { Payment } from './payment.model.js';
import { Payout } from './payout.model.js';

/**
 * A sale's instructor share, read from the ledger written when it was paid. Refunded payments
 * are no longer PAID, so they drop out of every figure.
 */
export async function findInstructorSales(instructorId: string) {
  return Payment.aggregate<{
    _id: Types.ObjectId;
    courseId: Types.ObjectId;
    paidAt: Date;
    amount: number;
    commissionBps: number;
  }>([
    {
      $match: {
        'split.instructorId': new Types.ObjectId(instructorId),
        status: 'PAID',
        currency: 'NGN',
      },
    },
    { $sort: { paidAt: -1 } },
    {
      $project: {
        courseId: 1,
        paidAt: 1,
        commissionBps: '$split.commissionBps',
        amount: {
          $sum: {
            $map: {
              input: {
                $filter: { input: '$ledger', cond: { $eq: ['$$this.type', 'INSTRUCTOR_SHARE'] } },
              },
              in: '$$this.amount',
            },
          },
        },
      },
    },
  ]);
}

export function findInstructorPayouts(instructorId: string) {
  return Payout.find({ instructorId, currency: 'NGN' }).sort({ createdAt: -1 }).limit(20).lean();
}
