/** Money records, as the administrator sees and corrects them. */
import { formatMoney, type PaymentStatus } from '@nexatech/shared';
import mongoose, { type Types } from 'mongoose';

import { AppError } from '../../lib/errors.js';
import { isPaystackConfigured, refundTransaction } from '../../lib/paystack.js';
import { Payment } from './payment.model.js';

export const PLATFORM_PARTY = 'platform';

export async function findPayments(input: {
  status?: PaymentStatus;
  /** Matches the reference, or one of `userIds`. */
  q?: string;
  userIds?: Types.ObjectId[];
  page: number;
  pageSize: number;
}) {
  const reference = input.q?.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const filter = {
    ...(input.status && { status: input.status }),
    ...(reference && {
      $or: [
        { reference: new RegExp(reference, 'i') },
        { userId: mongoose.trusted({ $in: input.userIds ?? [] }) },
      ],
    }),
  };
  const [payments, total] = await Promise.all([
    Payment.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((input.page - 1) * input.pageSize)
      .limit(input.pageSize)
      .lean(),
    Payment.countDocuments(filter),
  ]);
  return { payments, total };
}

/** Totals in kobo for NGN payments that are still paid, so refunds drop out. */
export async function sumSales(from: Date | null, to: Date) {
  const [totals] = await Payment.aggregate<{ gross: number; commission: number }>([
    {
      $match: {
        status: 'PAID',
        currency: 'NGN',
        paidAt: { ...(from && { $gte: from }), $lt: to },
      },
    },
    {
      $group: {
        _id: null,
        gross: { $sum: '$amount' },
        commission: {
          $sum: {
            $sum: {
              $map: {
                input: {
                  $filter: {
                    input: '$ledger',
                    cond: { $eq: ['$$this.type', 'PLATFORM_COMMISSION'] },
                  },
                },
                in: '$$this.amount',
              },
            },
          },
        },
      },
    },
  ]);
  return { gross: totals?.gross ?? 0, commission: totals?.commission ?? 0 };
}

/**
 * Records money that arrived in the bank. The bank's reference is unique here, so the same
 * transfer cannot be entered twice.
 */
export async function createManualPayment(input: {
  bankReference: string;
  userId: Types.ObjectId;
  courseId: Types.ObjectId;
  amount: number;
  /** Set when an instructor's course was sold: what they are owed. */
  instructor?: { id: Types.ObjectId; commissionBps: number };
}) {
  const { instructor, amount } = input;
  const commission = instructor ? Math.round((amount * instructor.commissionBps) / 10_000) : amount;
  try {
    const payment = await Payment.create({
      reference: `MAN-${input.bankReference}`,
      userId: input.userId,
      courseId: input.courseId,
      provider: 'MANUAL',
      amount,
      currency: 'NGN',
      status: 'PAID',
      paidAt: new Date(),
      ...(instructor && {
        split: { instructorId: instructor.id, commissionBps: instructor.commissionBps },
      }),
      ledger: [
        { type: 'GROSS', amount, party: input.userId.toString() },
        { type: 'PLATFORM_COMMISSION', amount: commission, party: PLATFORM_PARTY },
        ...(instructor
          ? [
              {
                type: 'INSTRUCTOR_SHARE' as const,
                amount: amount - commission,
                party: instructor.id.toString(),
              },
            ]
          : []),
      ],
    });
    return payment._id;
  } catch (error) {
    if (typeof error === 'object' && error && 'code' in error && error.code === 11000) {
      throw new AppError(409, 'CONFLICT', 'That bank reference has already been recorded', {
        bankReference: 'That bank reference has already been recorded',
      });
    }
    throw error;
  }
}

/** Undoes a record whose enrollment could not be granted. */
export async function discardPayment(id: Types.ObjectId): Promise<void> {
  await Payment.deleteOne({ _id: id, provider: 'MANUAL' });
}

/**
 * Refunds once. The status changes first, so a second click finds nothing to refund; it is put
 * back if the provider refuses.
 */
export async function refundPayment(id: string) {
  const payment = await Payment.findOneAndUpdate(
    { _id: id, status: 'PAID' },
    { $set: { status: 'REFUNDED', refundedAt: new Date() } },
    { returnDocument: 'after' },
  ).lean();
  if (!payment) throw new AppError(409, 'CONFLICT', 'Only a paid payment can be refunded');

  try {
    if (payment.provider === 'PAYSTACK') await refundTransaction(payment.reference);
    else if (payment.provider !== 'MANUAL') {
      throw new AppError(409, 'CONFLICT', 'Refund this payment from the provider’s dashboard');
    }
  } catch (error) {
    await Payment.updateOne({ _id: id }, { $set: { status: 'PAID' }, $unset: { refundedAt: 1 } });
    throw error;
  }
  await Payment.updateOne(
    { _id: id },
    { $push: { ledger: { type: 'REFUND', amount: payment.amount, party: PLATFORM_PARTY } } },
  );
  return {
    paymentId: payment._id,
    userId: payment.userId,
    courseId: payment.courseId,
    reference: payment.reference,
    total: formatMoney(payment.amount, payment.currency),
    providerRefunded: payment.provider === 'PAYSTACK' && isPaystackConfigured(),
  };
}
