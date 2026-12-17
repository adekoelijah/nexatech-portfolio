'use client';

import type { TrackReference } from '@livekit/components-react';
import {
  type ConnectionState,
  RoomEvent,
  Track,
  type Participant,
  type Room,
} from 'livekit-client';
import { useEffect, useReducer } from 'react';

export interface Person {
  identity: string;
  name: string;
  isLocal: boolean;
  isHost: boolean;
  isSpeaking: boolean;
  micOn: boolean;
  camera?: TrackReference;
  /** When their hand went up, or null. */
  handAt: number | null;
}

const EVENTS = [
  RoomEvent.ParticipantConnected,
  RoomEvent.ParticipantDisconnected,
  RoomEvent.ParticipantAttributesChanged,
  RoomEvent.ParticipantNameChanged,
  RoomEvent.TrackPublished,
  RoomEvent.TrackUnpublished,
  RoomEvent.TrackSubscribed,
  RoomEvent.TrackUnsubscribed,
  RoomEvent.TrackMuted,
  RoomEvent.TrackUnmuted,
  RoomEvent.LocalTrackPublished,
  RoomEvent.LocalTrackUnpublished,
  RoomEvent.ActiveSpeakersChanged,
  RoomEvent.ConnectionStateChanged,
  RoomEvent.RecordingStatusChanged,
] as const;

function videoOf(participant: Participant, source: Track.Source): TrackReference | undefined {
  const publication = participant.getTrackPublication(source);
  if (!publication?.track || publication.isMuted) return undefined;
  return { participant, publication, source };
}

/** A plain snapshot of the room, taken again whenever something in it changes. */
export function useRoomState(room: Room, instructorId: string) {
  const [, refresh] = useReducer((n: number) => n + 1, 0);

  useEffect(() => {
    EVENTS.forEach((event) => room.on(event, refresh));
    // Anything that happened between the first render and subscribing.
    refresh();
    return () => {
      EVENTS.forEach((event) => room.off(event, refresh));
    };
  }, [room]);

  const members: Participant[] = [room.localParticipant, ...room.remoteParticipants.values()];
  const people: Person[] = members
    .filter((p) => p.identity)
    .map((p) => ({
      identity: p.identity,
      name: p.name || 'Participant',
      isLocal: p === room.localParticipant,
      isHost: p.identity === instructorId,
      isSpeaking: p.isSpeaking,
      micOn: p.isMicrophoneEnabled,
      camera: videoOf(p, Track.Source.Camera),
      handAt: Number(p.attributes.hand) || null,
    }));
  const screen = members
    .map((p) => videoOf(p, Track.Source.ScreenShare))
    .find((track) => track !== undefined);

  return {
    people,
    screen,
    connection: room.state as ConnectionState,
    recording: room.isRecording,
  };
}

/** In low-data mode, take sound and shared screens but never cameras. */
export function useLowData(room: Room, lowData: boolean) {
  useEffect(() => {
    if (!lowData) return;
    const choose = () => {
      for (const participant of room.remoteParticipants.values()) {
        for (const publication of participant.trackPublications.values()) {
          publication.setSubscribed(publication.source !== Track.Source.Camera);
        }
      }
    };
    const events = [
      RoomEvent.Connected,
      RoomEvent.TrackPublished,
      RoomEvent.ParticipantConnected,
    ] as const;
    events.forEach((event) => room.on(event, choose));
    choose();
    return () => {
      events.forEach((event) => room.off(event, choose));
    };
  }, [room, lowData]);
}
