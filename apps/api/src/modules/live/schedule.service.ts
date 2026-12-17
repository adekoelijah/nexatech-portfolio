import { randomUUID } from 'node:crypto';

import mongoose, { type Types } from 'mongoose';

import { AppError, forbidden } from '../../lib/errors.js';
import { Attendance } from './attendance.model.js';
import { LiveSession } from './liveSession.model.js';

const MINUTE = 60_000;
const LONGEST_MS = 240 * MINUTE;

export async function findInstructorSessions(instructorId: string, now = new Date()) {
  const recent = new Date(now.getTime() - LONGEST_MS);
  const [open, past] = await Promise.all([
    LiveSession.find({
      instructorId,
      status: mongoose.trusted({ $in: ['SCHEDULED', 'LIVE'] }),
      startsAt: mongoose.trusted({ $gte: recent }),
    })
      .sort({ startsAt: 1 })
      .limit(100)
      .lean(),
    LiveSession.find({ instructorId, startsAt: mongoose.trusted({ $lt: now }) })
      .sort({ startsAt: -1 })
      .limit(20)
      .lean(),
  ]);
  // A class is over once its time has passed, unless it is still running.
  const over = (s: (typeof open)[number]) =>
    s.status !== 'LIVE' && s.startsAt.getTime() + s.durationMin * MINUTE < now.getTime();
  const upcoming = open.filter((s) => !over(s));
  const live = new Set(upcoming.map((s) => s._id.toString()));
  return { upcoming, past: past.filter((s) => !live.has(s._id.toString())) };
}

export async function attendanceCounts(sessionIds: Types.ObjectId[]) {
  const counts = await Attendance.aggregate<{ _id: Types.ObjectId; count: number }>([
    { $match: { sessionId: { $in: sessionIds } } },
    { $group: { _id: '$sessionId', count: { $sum: 1 } } },
  ]);
  return new Map(counts.map((c) => [c._id.toString(), c.count]));
}

export async function createSession(session: {
  cohortId: Types.ObjectId;
  courseId: Types.ObjectId;
  instructorId: string;
  title: string;
  startsAt: Date;
  durationMin: number;
}): Promise<string> {
  const ends = session.startsAt.getTime() + session.durationMin * MINUTE;
  const nearby = await LiveSession.find({
    instructorId: session.instructorId,
    status: mongoose.trusted({ $in: ['SCHEDULED', 'LIVE'] }),
    startsAt: mongoose.trusted({
      $gt: new Date(session.startsAt.getTime() - LONGEST_MS),
      $lt: new Date(ends),
    }),
  })
    .select('title startsAt durationMin')
    .lean();
  const clash = nearby.find(
    (other) => other.startsAt.getTime() + other.durationMin * MINUTE > session.startsAt.getTime(),
  );
  if (clash) {
    const message = `You are already teaching "${clash.title}" at that time`;
    throw new AppError(409, 'CONFLICT', message, { startsAt: message });
  }
  const created = await LiveSession.create({ ...session, roomName: `class-${randomUUID()}` });
  return created._id.toString();
}

/** Cancels a class that has not started. Returns it so the learners can be told. */
export async function cancelSession(sessionId: string, instructorId: string) {
  const session = await LiveSession.findById(sessionId).lean();
  if (!session) throw new AppError(404, 'NOT_FOUND', 'Class not found');
  if (session.instructorId.toString() !== instructorId) throw forbidden('This is not your class');
  const result = await LiveSession.updateOne(
    { _id: sessionId, status: 'SCHEDULED' },
    { $set: { status: 'CANCELLED' } },
  );
  if (result.modifiedCount === 0) {
    throw new AppError(409, 'CONFLICT', 'Only a class that has not started can be cancelled');
  }
  return session;
}
