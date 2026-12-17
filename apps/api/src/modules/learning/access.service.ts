/** Granting and removing access to a course as money arrives or is returned. */
import mongoose, { type Types } from 'mongoose';

import { AppError } from '../../lib/errors.js';
import { Enrollment } from './enrollment.model.js';

const alreadyEnrolled = () =>
  new AppError(409, 'CONFLICT', 'This learner is already enrolled in that course');

/** Claims the enrollment for one payment. Two payments for the same seat cannot both win. */
export async function activateEnrollment(
  userId: Types.ObjectId,
  courseId: Types.ObjectId,
  paymentId: Types.ObjectId,
): Promise<void> {
  try {
    // An upsert that matches nothing when access exists, so the unique index refuses a second one.
    await Enrollment.updateOne(
      { userId, courseId, status: mongoose.trusted({ $nin: ['ACTIVE', 'COMPLETED'] }) },
      { $set: { status: 'ACTIVE', paymentId } },
      { upsert: true },
    );
  } catch (error) {
    if (typeof error === 'object' && error && 'code' in error && error.code === 11000) {
      throw alreadyEnrolled();
    }
    throw error;
  }
}

/** Removes access bought with this payment, and only that. */
export async function refundEnrollment(paymentId: Types.ObjectId): Promise<void> {
  await Enrollment.updateOne({ paymentId }, { $set: { status: 'REFUNDED' } });
}
