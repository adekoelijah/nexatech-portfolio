import {
  AccessToken,
  EgressClient,
  EncodedFileOutput,
  RoomServiceClient,
  S3Upload,
  TrackSource,
  TrackType,
  WebhookReceiver,
} from 'livekit-server-sdk';

import { env } from '../config/env.js';
import { notConfigured } from './errors.js';

/** A short life: connected clients are sent fresh tokens by the server while they stay. */
const TOKEN_TTL = '5m';

export const isLiveConfigured = () =>
  Boolean(env.LIVEKIT_URL && env.LIVEKIT_API_KEY && env.LIVEKIT_API_SECRET);

export const isRecordingConfigured = () =>
  isLiveConfigured() &&
  Boolean(
    env.R2_ACCOUNT_ID &&
    env.R2_ACCESS_KEY_ID &&
    env.R2_SECRET_ACCESS_KEY &&
    env.R2_BUCKET &&
    env.R2_PUBLIC_URL,
  );

function credentials() {
  const { LIVEKIT_URL: url, LIVEKIT_API_KEY: key, LIVEKIT_API_SECRET: secret } = env;
  if (!url || !key || !secret) throw notConfigured('Live video');
  // The server APIs are HTTP; browsers connect over WebSocket.
  return { url, http: url.replace(/^ws/, 'http'), key, secret };
}

const rooms = () => {
  const { http, key, secret } = credentials();
  return new RoomServiceClient(http, key, secret);
};

const egress = () => {
  const { http, key, secret } = credentials();
  return new EgressClient(http, key, secret);
};

export async function createJoinToken(options: {
  room: string;
  identity: string;
  name: string;
  host: boolean;
}): Promise<{ url: string; token: string }> {
  const { url, key, secret } = credentials();
  const token = new AccessToken(key, secret, {
    identity: options.identity,
    name: options.name,
    ttl: TOKEN_TTL,
  });
  token.addGrant({
    roomJoin: true,
    room: options.room,
    canSubscribe: true,
    canPublish: true,
    canPublishData: true,
    // Only the instructor shares a screen. Names and attributes are set by this server alone.
    canPublishSources: [
      TrackSource.CAMERA,
      TrackSource.MICROPHONE,
      ...(options.host ? [TrackSource.SCREEN_SHARE, TrackSource.SCREEN_SHARE_AUDIO] : []),
    ],
    canUpdateOwnMetadata: false,
  });
  return { url, token: await token.toJwt() };
}

/** LiveKit answers "not found" for a room or person that is not there. */
async function ifPresent<T>(action: Promise<T>): Promise<T | null> {
  try {
    return await action;
  } catch (error) {
    const { status, code } = error as { status?: number; code?: string };
    if (status === 404 || code === 'not_found') return null;
    throw error;
  }
}

export interface RoomPerson {
  identity: string;
  attributes: Record<string, string>;
  /** The ids of their published microphone tracks. */
  microphones: string[];
}

export async function listPeople(room: string): Promise<RoomPerson[]> {
  const people = (await ifPresent(rooms().listParticipants(room))) ?? [];
  return people.map((person) => ({
    identity: person.identity,
    attributes: person.attributes,
    microphones: person.tracks
      .filter((t) => t.type === TrackType.AUDIO && t.source === TrackSource.MICROPHONE)
      .map((t) => t.sid),
  }));
}

export async function setHand(room: string, identity: string, raisedAt: string): Promise<void> {
  // An empty value removes the attribute.
  await rooms().updateParticipant(room, identity, { attributes: { hand: raisedAt } });
}

export async function muteTrack(room: string, identity: string, trackSid: string): Promise<void> {
  await rooms().mutePublishedTrack(room, identity, trackSid, true);
}

export async function removePerson(room: string, identity: string): Promise<void> {
  await ifPresent(rooms().removeParticipant(room, identity));
}

export async function closeRoom(room: string): Promise<void> {
  await ifPresent(rooms().deleteRoom(room));
}

export async function startRecording(room: string, filepath: string): Promise<string> {
  const output = new EncodedFileOutput({
    filepath,
    output: {
      case: 's3',
      value: new S3Upload({
        accessKey: env.R2_ACCESS_KEY_ID,
        secret: env.R2_SECRET_ACCESS_KEY,
        bucket: env.R2_BUCKET,
        endpoint: `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
        region: 'auto',
        forcePathStyle: true,
      }),
    },
  });
  const info = await egress().startRoomCompositeEgress(room, { file: output });
  return info.egressId;
}

export async function stopRecording(egressId: string): Promise<void> {
  await ifPresent(egress().stopEgress(egressId));
}

/** Throws unless the body was signed with our API secret. */
export function readWebhook(body: string, authorization: string | undefined) {
  const { key, secret } = credentials();
  return new WebhookReceiver(key, secret).receive(body, authorization);
}
