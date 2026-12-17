/**
 * Issuing and checking certificates. Whether a course was finished is decided by the learning
 * module, which calls in here; this module never asks it anything.
 */
import { randomInt } from 'node:crypto';

import type { CertificateCheck, CertificateDetails, CourseLevel } from '@nexatech/shared';
import mongoose, { type Types } from 'mongoose';

import { AppError } from '../../lib/errors.js';
import { Certificate } from './certificate.model.js';
import { Counter } from './counter.model.js';

export interface CertificateFacts {
  userId: Types.ObjectId;
  courseId: Types.ObjectId;
  learnerName: string;
  courseTitle: string;
  level: CourseLevel;
  instructorName: string;
  lessonCount: number;
  hours: number;
}

/** No 0, O, 1 or I, so a serial can be read aloud and typed. */
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const randomPart = () =>
  Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');

async function nextSerial(now: Date): Promise<string> {
  const year = now.getUTCFullYear();
  const counter = await Counter.findOneAndUpdate(
    { _id: `certificate-${year}` },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: 'after' },
  ).lean();
  return `NXT-${year}-${String(counter?.seq ?? 1).padStart(4, '0')}-${randomPart()}`;
}

/** One certificate per learner and course, however many requests arrive at once. */
export async function issueCertificate(facts: CertificateFacts): Promise<void> {
  const { userId, courseId } = facts;
  const existing = await Certificate.findOne({ userId, courseId }).select('revokedAt').lean();
  if (existing) {
    // Bought again after a refund, and finished: the same certificate is valid again.
    if (existing.revokedAt) {
      await Certificate.updateOne({ _id: existing._id }, { $set: { revokedAt: null } });
    }
    return;
  }
  const now = new Date();
  try {
    await Certificate.create({ ...facts, serial: await nextSerial(now), issuedAt: now });
  } catch (error) {
    // Another request issued it first.
    if (!(typeof error === 'object' && error && 'code' in error && error.code === 11000)) {
      throw error;
    }
  }
}

export async function revokeCertificate(
  userId: Types.ObjectId,
  courseId: Types.ObjectId,
): Promise<void> {
  await Certificate.updateOne(
    { userId, courseId, revokedAt: null },
    { $set: { revokedAt: new Date() } },
  );
}

export function findCertificatesForUser(userId: string) {
  return Certificate.find({ userId, revokedAt: null })
    .sort({ issuedAt: -1 })
    .select('serial courseId courseTitle issuedAt')
    .lean();
}

export async function certifiedCourseIds(userId: string): Promise<Set<string>> {
  const certificates = await findCertificatesForUser(userId);
  return new Set(certificates.map((c) => c.courseId.toString()));
}

const notFound = () => new AppError(404, 'NOT_FOUND', 'Certificate not found');

/** The holder's own. Someone else's looks exactly like a missing one. */
export async function getOwnCertificate(
  serial: string,
  userId: string,
): Promise<CertificateDetails> {
  const found = await Certificate.findOne({
    serial,
    userId: new mongoose.Types.ObjectId(userId),
  }).lean();
  if (!found) throw notFound();
  return {
    serial: found.serial,
    learnerName: found.learnerName,
    courseTitle: found.courseTitle,
    level: found.level,
    instructorName: found.instructorName,
    lessonCount: found.lessonCount,
    hours: found.hours,
    issuedAt: found.issuedAt.toISOString(),
    revoked: Boolean(found.revokedAt),
  };
}

export async function checkCertificate(serial: string): Promise<CertificateCheck> {
  const found = await Certificate.findOne({ serial }).lean();
  if (!found) throw notFound();
  return {
    serial: found.serial,
    learnerName: found.learnerName,
    courseTitle: found.courseTitle,
    issuedAt: found.issuedAt.toISOString(),
    revoked: Boolean(found.revokedAt),
  };
}
