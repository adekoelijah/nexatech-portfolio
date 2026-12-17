import mongoose, { type Types } from 'mongoose';

import { LiveSession } from './liveSession.model.js';

/** Sessions still to come (or running now) for these courses, soonest first. */
export function findUpcomingSessions(courseIds: Types.ObjectId[], from: Date, until: Date) {
  return LiveSession.find({
    courseId: mongoose.trusted({ $in: courseIds }),
    status: mongoose.trusted({ $in: ['SCHEDULED', 'LIVE'] }),
    // A class that started a little while ago can still be joined.
    startsAt: mongoose.trusted({
      $gte: new Date(from.getTime() - 3 * 60 * 60 * 1000),
      $lte: until,
    }),
  })
    .sort({ startsAt: 1 })
    .select('courseId cohortId title startsAt durationMin')
    .lean();
}

export function findSessionById(id: string) {
  return LiveSession.findById(id).lean();
}

/** Classes this person teaches that have not finished. */
export function findSessionsTaughtBy(instructorId: string, from: Date) {
  return LiveSession.find({
    instructorId,
    status: mongoose.trusted({ $in: ['SCHEDULED', 'LIVE'] }),
    startsAt: mongoose.trusted({ $gte: new Date(from.getTime() - 3 * 60 * 60 * 1000) }),
  })
    .sort({ startsAt: 1 })
    .limit(20)
    .lean();
}
