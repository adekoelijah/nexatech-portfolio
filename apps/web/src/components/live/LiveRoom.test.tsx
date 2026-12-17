import type { Classroom } from '@nexatech/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { DisconnectReason, RoomEvent, Track } from 'livekit-client';
import type { ReactNode } from 'react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { apiFetch } from '@/lib/api';

import { LiveRoom } from './LiveRoom';

/** Stands in for a LiveKit room, so the classroom can be tested without a video server. */
class FakeParticipant {
  attributes: Record<string, string> = {};
  isSpeaking = false;
  isMicrophoneEnabled = true;
  isCameraEnabled = false;
  isScreenShareEnabled = false;
  trackPublications = new Map();
  constructor(
    readonly identity: string,
    readonly name: string,
  ) {}
  getTrackPublication = vi.fn(() => undefined);
}

class FakeLocal extends FakeParticipant {
  readonly isLocal = true;
  setMicrophoneEnabled = vi.fn(async (on: boolean) => {
    this.isMicrophoneEnabled = on;
  });
  setCameraEnabled = vi.fn(async () => {});
  setScreenShareEnabled = vi.fn(async () => {});
  publishData = vi.fn<(data: Uint8Array, options: object) => Promise<void>>(async () => {});
}

class FakeRoom {
  private listeners = new Map<string, Set<(...args: unknown[]) => void>>();
  state = 'connected';
  isRecording = false;
  localParticipant: FakeLocal;
  remoteParticipants = new Map<string, FakeParticipant>();
  disconnect = vi.fn(async () => {});

  constructor(me: string, others: [string, string][]) {
    this.localParticipant = new FakeLocal(me, me === 'teacher' ? 'Tunde Bello' : 'Ada Okafor');
    for (const [id, name] of others) this.remoteParticipants.set(id, new FakeParticipant(id, name));
  }
  on(event: string, listener: (...args: unknown[]) => void) {
    const set = this.listeners.get(event) ?? new Set<(...args: unknown[]) => void>();
    this.listeners.set(event, set.add(listener));
    return this;
  }
  off(event: string, listener: (...args: unknown[]) => void) {
    this.listeners.get(event)?.delete(listener);
    return this;
  }
  emit(event: string, ...args: unknown[]) {
    act(() => this.listeners.get(event)?.forEach((listener) => listener(...args)));
  }
}

let room: FakeRoom;
let callbacks: { onConnected: () => void; onDisconnected: (reason: DisconnectReason) => void };

vi.mock('@livekit/components-react', () => ({
  LiveKitRoom: (props: typeof callbacks & { children: ReactNode }) => {
    callbacks = props;
    return props.children;
  },
  useRoomContext: () => room,
  RoomAudioRenderer: () => null,
  StartAudio: () => null,
  VideoTrack: () => null,
}));
vi.mock('@/lib/api', async (original) => ({
  ...(await original<object>()),
  apiFetch: vi.fn(async () => null),
}));

const info: Classroom = {
  id: 'class1',
  title: 'State, hooks and forms',
  courseTitle: 'React',
  courseSlug: 'react',
  instructorId: 'teacher',
  instructorName: 'Tunde Bello',
  startsAt: new Date().toISOString(),
  durationMin: 60,
  opensAt: new Date().toISOString(),
  status: 'LIVE',
  state: 'OPEN',
  isHost: false,
  removed: false,
  available: true,
  recordingAvailable: false,
};

function enter(as: 'learner' | 'teacher') {
  room = new FakeRoom(as, [
    as === 'teacher' ? ['learner', 'Ada Okafor'] : ['teacher', 'Tunde Bello'],
  ]);
  const onLeave = vi.fn();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <LiveRoom
        info={{ ...info, isHost: as === 'teacher' }}
        join={{ url: 'ws://test', token: 'test' }}
        choices={{ mic: true, camera: false, lowData: false }}
        onLeave={onLeave}
      />
    </QueryClientProvider>,
  );
  return onLeave;
}

const button = (name: RegExp) => screen.getByRole('button', { name });
const press = (key: string) => fireEvent.keyDown(window, { key });

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  Element.prototype.scrollIntoView = () => {};
});
beforeEach(() => vi.mocked(apiFetch).mockClear());
afterEach(cleanup);

describe('what each person can do', () => {
  it('gives a learner a raise-hand button and no instructor controls', () => {
    enter('learner');
    expect(button(/raise hand/i)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /end class/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /share screen/i })).toBeNull();
    expect(screen.getByText('people in class').parentElement?.textContent).toContain('2');
  });

  it('gives the instructor end-class and moderation controls', async () => {
    enter('teacher');
    expect(screen.queryByRole('button', { name: /raise hand/i })).toBeNull();
    fireEvent.click(screen.getByRole('tab', { name: /people/i }));

    fireEvent.click(button(/^mute\s*ada okafor/i));
    await waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith('/live/sessions/class1/participants/learner/mute', {
        method: 'POST',
      }),
    );

    // Removing and ending both ask first.
    fireEvent.click(button(/^remove\s*ada okafor/i));
    expect(screen.getByText(/will not be able to rejoin/i)).toBeTruthy();
    fireEvent.click(button(/^cancel$/i));
    fireEvent.click(button(/end class/i));
    expect(screen.getByText(/end class for everyone/i)).toBeTruthy();
    expect(apiFetch).toHaveBeenCalledTimes(1);
  });
});

describe('hands, microphone and keyboard', () => {
  it('raises a hand with H, through the API', async () => {
    enter('learner');
    press('h');
    await waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith('/live/sessions/class1/hand', {
        method: 'POST',
        body: { raised: true },
      }),
    );
  });

  it('shows and announces raised hands', () => {
    enter('teacher');
    const learner = new FakeParticipant('learner', 'Ada Okafor');
    learner.attributes = { hand: '100' };
    room.remoteParticipants.set('learner', learner);
    room.emit(RoomEvent.ParticipantAttributesChanged, { hand: '100' }, learner);
    expect(screen.getByText('Ada Okafor raised their hand')).toBeTruthy();
    expect(screen.getAllByLabelText('Hand raised').length).toBeGreaterThan(0);
  });

  it('toggles the microphone with M, and not while typing', async () => {
    enter('learner');
    fireEvent.keyDown(screen.getByLabelText('Message the class'), { key: 'm' });
    expect(room.localParticipant.setMicrophoneEnabled).not.toHaveBeenCalled();
    press('m');
    await waitFor(() =>
      expect(room.localParticipant.setMicrophoneEnabled).toHaveBeenCalledWith(false),
    );
  });

  it('says so when the instructor mutes you, but not when you mute yourself', () => {
    enter('learner');
    const mine = { source: Track.Source.Microphone };
    press('m');
    room.emit(RoomEvent.TrackMuted, mine, room.localParticipant);
    expect(screen.queryByText('You were muted by the instructor')).toBeNull();
    room.emit(RoomEvent.TrackMuted, mine, room.localParticipant);
    expect(screen.getByText('You were muted by the instructor')).toBeTruthy();
  });

  it('lists the shortcuts', () => {
    enter('learner');
    press('?');
    expect(screen.getByText('Keyboard shortcuts')).toBeTruthy();
  });
});

describe('chat', () => {
  const receive = (payload: string) =>
    room.emit(
      RoomEvent.DataReceived,
      new TextEncoder().encode(payload),
      room.remoteParticipants.get('teacher'),
      undefined,
      'chat',
    );

  it('shows messages as plain text under the sender LiveKit reports', () => {
    enter('learner');
    receive(JSON.stringify({ id: '1', text: '<img src=x onerror=alert(1)>' }));
    const log = screen.getByRole('log');
    expect(log.textContent).toContain('<img src=x onerror=alert(1)>');
    expect(log.textContent).toContain('Tunde Bello');
    expect(log.querySelector('img')).toBeNull();
  });

  it('ignores anything malformed or too long', () => {
    enter('learner');
    receive('not json');
    receive(JSON.stringify({ id: '2', text: 'x'.repeat(501) }));
    expect(screen.getByRole('log').querySelectorAll('li')).toHaveLength(0);
  });

  it('sends what you type to the room', async () => {
    enter('learner');
    fireEvent.change(screen.getByLabelText('Message the class'), { target: { value: ' Hello ' } });
    fireEvent.click(button(/^send$/i));
    await waitFor(() => expect(screen.getByRole('log').textContent).toContain('Hello'));
    const [data, options] = room.localParticipant.publishData.mock.calls[0] ?? [];
    expect(JSON.parse(new TextDecoder().decode(data))).toMatchObject({ text: 'Hello' });
    expect(options).toEqual({ reliable: true, topic: 'chat' });
  });
});

describe('leaving', () => {
  it.each([
    [DisconnectReason.CLIENT_INITIATED, 'left'],
    [DisconnectReason.ROOM_DELETED, 'ended'],
    [DisconnectReason.PARTICIPANT_REMOVED, 'removed'],
    [DisconnectReason.DUPLICATE_IDENTITY, 'elsewhere'],
    [DisconnectReason.SIGNAL_CLOSE, 'lost'],
  ])('reports why the connection closed (%s)', (reason, expected) => {
    const onLeave = enter('learner');
    act(() => {
      callbacks.onConnected();
      callbacks.onDisconnected(reason);
    });
    expect(onLeave).toHaveBeenCalledWith(expected);
  });
});
