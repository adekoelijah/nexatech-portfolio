import type { WebhookEvent } from 'livekit-server-sdk';

import { logger } from '../../config/logger.js';
import * as livekit from '../../lib/livekit.js';
import { Attendance } from './attendance.model.js';
import { classState, isValidId, markLive, record, recordingUrl } from './classroom.service.js';
import { LiveSession } from './liveSession.model.js';

// Values from LiveKit's protocol.
const DUPLICATE_IDENTITY = 2;
const EGRESS_COMPLETE = 3;

async function joined(roomName: string, userId: string): Promise<void> {
  const session = await LiveSession.findOne({ roomName }).lean();
  if (!session) return;

  const removed = (session.removedUserIds ?? []).some((id) => id.toString() === userId);
  // A token outlives "remove" and "end class" by a few minutes, so check again on arrival.
  if (removed || classState(session) === 'ENDED') {
    await livekit.removePerson(roomName, userId);
    return;
  }
  await Attendance.updateOne(
    { sessionId: session._id, userId },
    { $set: { joinedAt: new Date() }, $unset: { leftAt: 1 } },
    { upsert: true },
  );
  if (session.instructorId.toString() !== userId) return;

  await markLive(session._id);
  if (livekit.isRecordingConfigured() && !session.egressId) {
    // The class goes on even if recording cannot start.
    await record(session).catch((error: unknown) => {
      logger.error({ error, sessionId: session._id.toString() }, 'Could not start recording');
    });
  }
}

async function left(roomName: string, userId: string): Promise<void> {
  const session = await LiveSession.findOne({ roomName }).select('_id').lean();
  if (!session) return;
  const open = await Attendance.findOne({ sessionId: session._id, userId, leftAt: null }).lean();
  if (!open) return;
  const now = new Date();
  const minutes = Math.round((now.getTime() - open.joinedAt.getTime()) / 60_000);
  await Attendance.updateOne({ _id: open._id }, { $set: { leftAt: now }, $inc: { minutes } });
}

export async function handleLiveEvent(event: WebhookEvent): Promise<void> {
  const roomName = event.room?.name;
  const participant = event.participant;
  // Recorders and other service participants are not people.
  const userId = participant && isValidId(participant.identity) ? participant.identity : undefined;

  if (event.event === 'participant_joined' && roomName && userId) {
    await joined(roomName, userId);
  } else if (event.event === 'participant_left' && roomName && userId) {
    // Opening a second tab replaces the first one; they are still in class.
    if ((participant?.disconnectReason as number) !== DUPLICATE_IDENTITY) {
      await left(roomName, userId);
    }
  } else if (event.event === 'room_finished' && roomName) {
    const session = await LiveSession.findOne({ roomName, status: 'LIVE' }).lean();
    // An empty room before the end of class is a break, not the end.
    if (session && Date.now() >= session.startsAt.getTime() + session.durationMin * 60_000) {
      await LiveSession.updateOne({ _id: session._id }, { $set: { status: 'ENDED' } });
    }
  } else if (event.event === 'egress_ended' && event.egressInfo) {
    const { egressId, status, fileResults } = event.egressInfo;
    const file = (status as number) === EGRESS_COMPLETE ? fileResults[0]?.filename : undefined;
    await LiveSession.updateOne(
      { egressId },
      { $unset: { egressId: 1 }, ...(file && { $set: { recordingUrl: recordingUrl(file) } }) },
    );
  }
}
