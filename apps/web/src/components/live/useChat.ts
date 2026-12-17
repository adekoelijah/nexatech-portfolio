'use client';

import { chatMessageSchema } from '@nexatech/shared';
import { RoomEvent, type RemoteParticipant, type Room } from 'livekit-client';
import { useCallback, useEffect, useState } from 'react';

export interface ChatLine {
  id: string;
  from: string;
  name: string;
  text: string;
  mine: boolean;
}

const TOPIC = 'chat';
const KEEP = 200;

/** Chat travels peer to peer through the room and is not stored. */
export function useChat(room: Room) {
  const [lines, setLines] = useState<ChatLine[]>([]);

  const add = useCallback((line: ChatLine) => {
    setLines((current) => [...current, line].slice(-KEEP));
  }, []);

  useEffect(() => {
    const receive = (
      payload: Uint8Array,
      sender?: RemoteParticipant,
      _kind?: unknown,
      topic?: string,
    ) => {
      if (topic !== TOPIC || !sender) return;
      let data: unknown;
      try {
        data = JSON.parse(new TextDecoder().decode(payload));
      } catch {
        return;
      }
      // The sender is who LiveKit says it is; only the text comes from their browser.
      const message = chatMessageSchema.safeParse(data);
      if (!message.success) return;
      add({
        id: `${sender.identity}-${message.data.id}`,
        from: sender.identity,
        name: sender.name || 'Participant',
        text: message.data.text,
        mine: false,
      });
    };
    room.on(RoomEvent.DataReceived, receive);
    return () => {
      room.off(RoomEvent.DataReceived, receive);
    };
  }, [room, add]);

  const send = useCallback(
    async (text: string) => {
      const message = chatMessageSchema.parse({ id: crypto.randomUUID(), text });
      await room.localParticipant.publishData(new TextEncoder().encode(JSON.stringify(message)), {
        reliable: true,
        topic: TOPIC,
      });
      add({
        id: message.id,
        from: room.localParticipant.identity,
        name: room.localParticipant.name || 'You',
        text: message.text,
        mine: true,
      });
    },
    [room, add],
  );

  return { lines, send };
}
