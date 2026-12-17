'use client';

import {
  LiveKitRoom,
  RoomAudioRenderer,
  StartAudio,
  useRoomContext,
} from '@livekit/components-react';
import type { Classroom, ClassToken } from '@nexatech/shared';
import {
  DisconnectReason,
  MediaDeviceFailure,
  RoomEvent,
  type TrackPublication,
} from 'livekit-client';
import {
  CircleHelp,
  Hand,
  MessageSquare,
  Mic,
  MicOff,
  MonitorUp,
  PhoneOff,
  Users,
  Video,
  VideoOff,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { errorMessage } from '@/components/auth/formErrors';
import { Logo } from '@/components/shared/Logo';
import { Button } from '@/components/ui/Button';
import { useClassActions } from '@/features/useClassroom';

import type { JoinChoices } from './Lobby';
import { Modal } from './Modal';
import { SidePanel, type Tab } from './SidePanel';
import { ParticipantStrip, Stage } from './Stage';
import { ToggleButton } from './ToggleButton';
import { useChat } from './useChat';
import { useLowData, useRoomState, type Person } from './useRoomState';

export type LeaveReason = 'left' | 'ended' | 'removed' | 'elsewhere' | 'lost' | 'failed';

function reasonFor(reason?: DisconnectReason): LeaveReason {
  if (reason === DisconnectReason.CLIENT_INITIATED) return 'left';
  if (reason === DisconnectReason.ROOM_DELETED) return 'ended';
  if (reason === DisconnectReason.PARTICIPANT_REMOVED) return 'removed';
  if (reason === DisconnectReason.DUPLICATE_IDENTITY) return 'elsewhere';
  return 'lost';
}

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

function RecordingBadge() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const started = Date.now();
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <p className="flex items-center gap-2 text-sm font-semibold text-danger">
      <span aria-hidden className="size-2 rounded-pill bg-danger" />
      REC {clock(seconds)}
    </p>
  );
}

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));

function InClass({ info, lowData }: { info: Classroom; lowData: boolean }) {
  const room = useRoomContext();
  const { people, screen, connection, recording } = useRoomState(room, info.instructorId);
  const chat = useChat(room);
  const actions = useClassActions(info.id);
  useLowData(room, lowData);

  const [tab, setTab] = useState<Tab>('chat');
  const [panelOpen, setPanelOpen] = useState(false);
  const [readCount, setReadCount] = useState(0);
  const [dialog, setDialog] = useState<'help' | 'end' | Person | null>(null);
  const [notice, setNotice] = useState('');
  const [speaker, setSpeaker] = useState<string>();
  const mutingSelf = useRef(false);

  const me = people.find((p) => p.isLocal);
  const handRaised = Boolean(me?.handAt);
  const micOn = Boolean(me?.micOn);
  const cameraOn = room.localParticipant.isCameraEnabled;
  const sharing = room.localParticipant.isScreenShareEnabled;
  const canShare = info.isHost && 'getDisplayMedia' in (navigator.mediaDevices ?? {});
  const unread = tab === 'chat' && panelOpen ? 0 : chat.lines.length - readCount;

  // Stay on the last person who spoke, so the picture does not jump during pauses.
  const talking = people.find((p) => p.isSpeaking && !p.isLocal)?.identity;
  if (talking && talking !== speaker) setSpeaker(talking);
  const focus = people.find((p) => p.identity === speaker) ?? people.find((p) => p.isHost) ?? me;

  const report = (error: unknown) => setNotice(errorMessage(error));
  const device = async (change: () => Promise<unknown>, name: string) => {
    try {
      await change();
    } catch (error) {
      // Closing the screen picker is a choice, not an error.
      if (MediaDeviceFailure.getFailure(error) !== MediaDeviceFailure.PermissionDenied) {
        setNotice(`Could not use your ${name}.`);
      } else if (name !== 'screen') {
        setNotice(`Allow access to your ${name} in the browser.`);
      }
    }
  };
  const toggleMic = () => {
    mutingSelf.current = micOn;
    void device(() => room.localParticipant.setMicrophoneEnabled(!micOn), 'microphone');
  };
  const toggleCamera = () => {
    if (lowData) return setNotice('Cameras are off in low-data mode.');
    void device(() => room.localParticipant.setCameraEnabled(!cameraOn), 'camera');
  };
  const toggleShare = () =>
    void device(
      () => room.localParticipant.setScreenShareEnabled(!sharing, { audio: true }),
      'screen',
    );
  const toggleHand = () => actions.hand.mutate({ raised: !handRaised }, { onError: report });

  // Announcements for hands going up and being muted by someone else.
  useEffect(() => {
    const hand = (
      changed: Record<string, string>,
      participant: { name?: string; isLocal: boolean },
    ) => {
      if (changed.hand && !participant.isLocal) {
        setNotice(`${participant.name ?? 'Someone'} raised their hand`);
      }
    };
    const muted = (publication: TrackPublication, participant: { isLocal: boolean }) => {
      if (!participant.isLocal || publication.source !== 'microphone') return;
      if (!mutingSelf.current) setNotice('You were muted by the instructor');
      mutingSelf.current = false;
    };
    room.on(RoomEvent.ParticipantAttributesChanged, hand);
    room.on(RoomEvent.TrackMuted, muted);
    return () => {
      room.off(RoomEvent.ParticipantAttributesChanged, hand);
      room.off(RoomEvent.TrackMuted, muted);
    };
  }, [room]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), 5000);
    return () => clearTimeout(timer);
  }, [notice]);

  // Kept in a ref so the listener is attached once and still sees the current state.
  const shortcuts = useRef<Record<string, () => void>>({});
  useEffect(() => {
    shortcuts.current = {
      m: toggleMic,
      v: toggleCamera,
      h: info.isHost ? () => {} : toggleHand,
      '?': () => setDialog('help'),
    };
  });
  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
      if (isTyping(event.target)) return;
      shortcuts.current[event.key.toLowerCase()]?.();
    };
    window.addEventListener('keydown', press);
    return () => window.removeEventListener('keydown', press);
  }, []);

  const openPanel = (next: Tab) => {
    setTab(next);
    setPanelOpen(true);
    if (next === 'chat') setReadCount(chat.lines.length);
  };

  return (
    <div className="flex h-dvh flex-col">
      <header className="flex shrink-0 items-center gap-3 border-b border-line px-4 py-2.5">
        <div className="hidden sm:block">
          <Logo variant="academy" />
        </div>
        <h1 className="min-w-0 flex-1 truncate text-base font-bold sm:text-lg">{info.title}</h1>
        {recording && <RecordingBadge />}
        <p className="flex items-center gap-1.5 text-sm text-textSoft">
          <Users aria-hidden className="size-4" />
          {people.length} <span className="sr-only">people in class</span>
        </p>
      </header>

      {connection !== 'connected' && (
        <p
          role="status"
          className="bg-warning px-4 py-1.5 text-center text-sm font-semibold text-bg"
        >
          {connection === 'connecting' ? 'Connecting…' : 'Connection lost. Reconnecting…'}
        </p>
      )}

      <div className="flex min-h-0 flex-1">
        <div className="relative flex min-w-0 flex-1 flex-col gap-3 p-3 sm:p-4">
          <Stage focus={focus} screen={screen} handRaised={handRaised} />
          <ParticipantStrip people={people} />
          <StartAudio
            label="Tap to hear the class"
            className="absolute top-6 left-1/2 min-h-11 -translate-x-1/2 cursor-pointer rounded-pill bg-lime px-5 text-sm font-semibold text-bg"
          />
        </div>
        <SidePanel
          open={panelOpen}
          tab={tab}
          onTab={openPanel}
          onClose={() => {
            setPanelOpen(false);
            setReadCount(chat.lines.length);
          }}
          lines={chat.lines}
          onSend={chat.send}
          people={people}
          isHost={info.isHost}
          onMute={(person) => actions.mute.mutate(person.identity, { onError: report })}
          onRemove={(person) => setDialog(person)}
          onLowerHands={() => actions.lowerHands.mutate(undefined, { onError: report })}
        />
      </div>

      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-28 z-30 flex justify-center px-4"
      >
        {notice && (
          <p className="rounded-pill border border-line bg-surface px-4 py-2 text-sm font-medium">
            {notice}
          </p>
        )}
      </div>

      <footer
        aria-label="Class controls"
        className="flex shrink-0 flex-wrap items-center justify-center gap-2 border-t border-line px-3 py-3"
      >
        <ToggleButton tone={micOn ? 'plain' : 'off'} aria-pressed={micOn} onClick={toggleMic}>
          {micOn ? (
            <Mic aria-hidden className="size-4" />
          ) : (
            <MicOff aria-hidden className="size-4" />
          )}
          Mic
        </ToggleButton>
        <ToggleButton
          tone={cameraOn ? 'plain' : 'off'}
          aria-pressed={cameraOn}
          onClick={toggleCamera}
        >
          {cameraOn ? (
            <Video aria-hidden className="size-4" />
          ) : (
            <VideoOff aria-hidden className="size-4" />
          )}
          Camera
        </ToggleButton>
        {!info.isHost && (
          <ToggleButton
            tone={handRaised ? 'lime' : 'plain'}
            aria-pressed={handRaised}
            disabled={actions.hand.isPending}
            onClick={toggleHand}
          >
            <Hand aria-hidden className="size-4" />
            {handRaised ? 'Lower hand' : 'Raise hand'}
          </ToggleButton>
        )}
        {canShare && (
          <ToggleButton
            tone={sharing ? 'violet' : 'plain'}
            aria-pressed={sharing}
            onClick={toggleShare}
          >
            <MonitorUp aria-hidden className="size-4" />
            {sharing ? 'Stop sharing' : 'Share screen'}
          </ToggleButton>
        )}
        <ToggleButton className="lg:hidden" onClick={() => openPanel('chat')}>
          <MessageSquare aria-hidden className="size-4" />
          Chat{unread > 0 && ` (${unread})`}
        </ToggleButton>
        <ToggleButton className="lg:hidden" onClick={() => openPanel('people')}>
          <Users aria-hidden className="size-4" />
          People
        </ToggleButton>
        {info.isHost && info.recordingAvailable && (
          <ToggleButton
            disabled={actions.recording.isPending}
            onClick={() => actions.recording.mutate({ active: !recording }, { onError: report })}
          >
            {recording ? 'Stop recording' : 'Record'}
          </ToggleButton>
        )}
        <ToggleButton
          aria-label="Keyboard shortcuts"
          className="px-3.5"
          onClick={() => setDialog('help')}
        >
          <CircleHelp aria-hidden className="size-5" />
        </ToggleButton>
        <ToggleButton tone={info.isHost ? 'plain' : 'leave'} onClick={() => void room.disconnect()}>
          <PhoneOff aria-hidden className="size-4" />
          Leave class
        </ToggleButton>
        {info.isHost && (
          <ToggleButton tone="leave" onClick={() => setDialog('end')}>
            End class
          </ToggleButton>
        )}
      </footer>

      {dialog === 'help' && (
        <Modal title="Keyboard shortcuts" onClose={() => setDialog(null)}>
          <dl className="mt-4 space-y-2 text-sm">
            {[
              ['M', 'Mute or unmute your microphone'],
              ['V', 'Turn your camera on or off'],
              ...(info.isHost ? [] : [['H', 'Raise or lower your hand']]),
              ['?', 'Show this list'],
            ].map(([key, action]) => (
              <div key={key} className="flex gap-3">
                <dt className="w-8 rounded-input bg-surface3 text-center font-mono">{key}</dt>
                <dd className="text-textSoft">{action}</dd>
              </div>
            ))}
          </dl>
          <form method="dialog" className="mt-5">
            <Button type="submit" variant="secondary" block>
              Close
            </Button>
          </form>
        </Modal>
      )}
      {dialog === 'end' && (
        <Modal title="End class for everyone?" onClose={() => setDialog(null)}>
          <p className="mt-2 text-sm text-textMuted">
            Everyone is disconnected and the class cannot be reopened.
          </p>
          <div className="mt-5 flex gap-3">
            <Button variant="secondary" block onClick={() => setDialog(null)}>
              Cancel
            </Button>
            <Button
              block
              className="border-danger bg-danger"
              disabled={actions.end.isPending}
              onClick={() => actions.end.mutate(undefined, { onError: report })}
            >
              End class
            </Button>
          </div>
        </Modal>
      )}
      {dialog && typeof dialog === 'object' && (
        <Modal title={`Remove ${dialog.name}?`} onClose={() => setDialog(null)}>
          <p className="mt-2 text-sm text-textMuted">They will not be able to rejoin this class.</p>
          <div className="mt-5 flex gap-3">
            <Button variant="secondary" block onClick={() => setDialog(null)}>
              Cancel
            </Button>
            <Button
              block
              className="border-danger bg-danger"
              onClick={() => {
                actions.remove.mutate(dialog.identity, { onError: report });
                setDialog(null);
              }}
            >
              Remove
            </Button>
          </div>
        </Modal>
      )}
    </div>
  );
}

export function LiveRoom({
  info,
  join,
  choices,
  onLeave,
}: {
  info: Classroom;
  join: ClassToken;
  choices: JoinChoices;
  onLeave: (reason: LeaveReason) => void;
}) {
  const connected = useRef(false);

  return (
    <LiveKitRoom
      serverUrl={join.url}
      token={join.token}
      connect
      audio={choices.mic}
      video={choices.camera && !choices.lowData}
      options={{ adaptiveStream: true, dynacast: true }}
      connectOptions={{ autoSubscribe: !choices.lowData }}
      onConnected={() => {
        connected.current = true;
      }}
      onDisconnected={(reason) => {
        // A connection that never opened is reported through onError instead.
        if (connected.current) onLeave(reasonFor(reason));
      }}
      onError={() => {
        if (!connected.current) onLeave('failed');
      }}
      // A blocked camera or microphone must not stop someone attending.
      onMediaDeviceFailure={() => {}}
    >
      <RoomAudioRenderer />
      <InClass info={info} lowData={choices.lowData} />
    </LiveKitRoom>
  );
}
