import type { Classroom, Role, TeachingSession } from '@nexatech/shared';
import mongoose from 'mongoose';

import { env } from '../../config/env.js';
import { AppError, forbidden, notConfigured } from '../../lib/errors.js';
import * as livekit from '../../lib/livekit.js';
import { findCoursesByIds } from '../catalog/index.js';
import { findCourseEnrollment } from '../learning/index.js';
import { findActiveById } from '../users/index.js';
import { findSessionById, findSessionsTaughtBy } from './live.service.js';
import { LiveSession } from './liveSession.model.js';

const MINUTE = 60_000;
/** The classroom opens this long before class. */
const OPENS_EARLY_MS = 15 * MINUTE;
/** A class nobody started closes this long after it should have ended. */
const LATE_MS = 60 * MINUTE;
/** A running class cannot stay open for ever. */
const OVERRUN_MS = 180 * MINUTE;

export interface Viewer {
  id: string;
  role: Role;
}

type Session = NonNullable<Awaited<ReturnType<typeof findSessionById>>>;

export function classState(
  session: Pick<Session, 'status' | 'startsAt' | 'durationMin'>,
  now = new Date(),
): Classroom['state'] {
  if (session.status === 'CANCELLED') return 'CANCELLED';
  if (session.status === 'ENDED') return 'ENDED';
  const starts = session.startsAt.getTime();
  const ends = starts + session.durationMin * MINUTE;
  const grace = session.status === 'LIVE' ? OVERRUN_MS : LATE_MS;
  if (now.getTime() > ends + grace) return 'ENDED';
  if (session.status !== 'LIVE' && now.getTime() < starts - OPENS_EARLY_MS) return 'TOO_EARLY';
  return 'OPEN';
}

const isHost = (session: Session, viewer: Viewer) =>
  viewer.role === 'ADMIN' || session.instructorId.toString() === viewer.id;

/** Every classroom action starts here: the session exists and this person belongs in it. */
async function requireClass(sessionId: string, viewer: Viewer) {
  const session = await findSessionById(sessionId);
  if (!session) throw new AppError(404, 'NOT_FOUND', 'Class not found');
  const host = isHost(session, viewer);
  if (!host) {
    const enrollment = await findCourseEnrollment(viewer.id, session.courseId.toString());
    const cohort = enrollment?.cohortId?.toString();
    if (!enrollment || (cohort && cohort !== session.cohortId.toString())) {
      throw forbidden('This class is only for learners enrolled in the course');
    }
  }
  const removed = (session.removedUserIds ?? []).some((id) => id.toString() === viewer.id);
  return { session, host, removed };
}

async function requireHost(sessionId: string, viewer: Viewer) {
  const context = await requireClass(sessionId, viewer);
  if (!context.host) throw forbidden('Only the instructor can do that');
  return context;
}

/** For anything that happens inside the room. */
async function requireInClass(sessionId: string, viewer: Viewer) {
  const context = await requireClass(sessionId, viewer);
  if (context.removed) throw forbidden('You were removed from this class');
  if (classState(context.session) !== 'OPEN') {
    throw new AppError(409, 'CONFLICT', 'This class is not running');
  }
  return context;
}

export async function getClassroom(sessionId: string, viewer: Viewer): Promise<Classroom> {
  const { session, host, removed } = await requireClass(sessionId, viewer);
  const [[course], instructor] = await Promise.all([
    findCoursesByIds([session.courseId]),
    findActiveById(session.instructorId.toString()),
  ]);
  if (!course) throw new AppError(404, 'NOT_FOUND', 'Class not found');
  return {
    id: session._id.toString(),
    title: session.title,
    courseTitle: course.title,
    courseSlug: course.slug,
    instructorId: session.instructorId.toString(),
    instructorName: instructor?.name ?? 'your instructor',
    startsAt: session.startsAt.toISOString(),
    durationMin: session.durationMin,
    opensAt: new Date(session.startsAt.getTime() - OPENS_EARLY_MS).toISOString(),
    status: session.status,
    state: classState(session),
    isHost: host,
    removed,
    available: livekit.isLiveConfigured(),
    recordingAvailable: livekit.isRecordingConfigured(),
  };
}

export async function joinClass(sessionId: string, viewer: Viewer) {
  const { session, host, removed } = await requireClass(sessionId, viewer);
  if (removed) throw forbidden('You were removed from this class');
  const state = classState(session);
  if (state === 'TOO_EARLY') {
    throw new AppError(409, 'CONFLICT', 'The classroom opens 15 minutes before class');
  }
  if (state !== 'OPEN') throw new AppError(409, 'CONFLICT', 'This class has finished');

  const user = await findActiveById(viewer.id);
  if (!user) throw forbidden();
  const join = await livekit.createJoinToken({
    room: session.roomName,
    identity: viewer.id,
    name: user.name,
    host,
  });
  if (host) await markLive(session._id);
  return join;
}

export async function markLive(sessionId: Session['_id']): Promise<void> {
  await LiveSession.updateOne(
    { _id: sessionId, status: 'SCHEDULED' },
    { $set: { status: 'LIVE' } },
  );
}

export async function raiseHand(sessionId: string, viewer: Viewer, raised: boolean) {
  const { session } = await requireInClass(sessionId, viewer);
  const people = await livekit.listPeople(session.roomName);
  if (!people.some((person) => person.identity === viewer.id)) {
    throw new AppError(409, 'CONFLICT', 'Join the class first');
  }
  // The time it went up, so the instructor can answer hands in order.
  await livekit.setHand(session.roomName, viewer.id, raised ? String(Date.now()) : '');
}

export async function lowerAllHands(sessionId: string, viewer: Viewer) {
  const { session } = await requireHost(sessionId, viewer);
  const people = await livekit.listPeople(session.roomName);
  await Promise.all(
    people
      .filter((person) => person.attributes.hand)
      .map((person) => livekit.setHand(session.roomName, person.identity, '')),
  );
}

export async function muteParticipant(sessionId: string, viewer: Viewer, userId: string) {
  const { session } = await requireHost(sessionId, viewer);
  const people = await livekit.listPeople(session.roomName);
  const person = people.find((p) => p.identity === userId);
  if (!person) throw new AppError(404, 'NOT_FOUND', 'That person has left the class');
  await Promise.all(
    person.microphones.map((track) => livekit.muteTrack(session.roomName, userId, track)),
  );
}

export async function removeParticipant(sessionId: string, viewer: Viewer, userId: string) {
  const { session } = await requireHost(sessionId, viewer);
  if (userId === viewer.id || userId === session.instructorId.toString()) {
    throw new AppError(400, 'BAD_REQUEST', 'The instructor cannot be removed');
  }
  // Recorded first, so they cannot slip back in while being disconnected.
  await LiveSession.updateOne({ _id: session._id }, { $addToSet: { removedUserIds: userId } });
  await livekit.removePerson(session.roomName, userId);
}

const recordingPath = (session: Session) =>
  `recordings/${session._id.toString()}-${Date.now()}.mp4`;

export async function record(session: Session): Promise<void> {
  const egressId = await livekit.startRecording(session.roomName, recordingPath(session));
  await LiveSession.updateOne({ _id: session._id }, { $set: { egressId } });
}

export async function setRecording(sessionId: string, viewer: Viewer, active: boolean) {
  const { session } = await requireHost(sessionId, viewer);
  if (!livekit.isRecordingConfigured()) throw notConfigured('Recording');
  if (active) {
    if (classState(session) !== 'OPEN') {
      throw new AppError(409, 'CONFLICT', 'This class is not running');
    }
    if (session.egressId) throw new AppError(409, 'CONFLICT', 'Recording is already on');
    await record(session);
  } else if (session.egressId) {
    await livekit.stopRecording(session.egressId);
    await LiveSession.updateOne({ _id: session._id }, { $unset: { egressId: 1 } });
  }
}

export async function endClass(sessionId: string, viewer: Viewer) {
  const { session } = await requireHost(sessionId, viewer);
  await LiveSession.updateOne({ _id: session._id }, { $set: { status: 'ENDED' } });
  if (session.egressId) await livekit.stopRecording(session.egressId);
  await livekit.closeRoom(session.roomName);
}

export async function listTeaching(viewer: Viewer, now = new Date()): Promise<TeachingSession[]> {
  const sessions = (await findSessionsTaughtBy(viewer.id, now)).filter(
    (session) => classState(session, now) !== 'ENDED',
  );
  const courses = await findCoursesByIds(sessions.map((s) => s.courseId));
  const titles = new Map(courses.map((c) => [c._id.toString(), c.title]));
  return sessions.map((session) => ({
    id: session._id.toString(),
    title: session.title,
    courseTitle: titles.get(session.courseId.toString()) ?? 'Course',
    startsAt: session.startsAt.toISOString(),
    durationMin: session.durationMin,
  }));
}

/** Where a finished recording can be read from. */
export const recordingUrl = (filename: string) =>
  `${env.R2_PUBLIC_URL?.replace(/\/$/, '')}/${filename.replace(/^\//, '')}`;

export const isValidId = (value: string) => mongoose.isObjectIdOrHexString(value);
