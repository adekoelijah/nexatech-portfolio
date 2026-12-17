'use client';

import type { Classroom } from '@nexatech/shared';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { clockTime, longDate, startsIn } from '@/lib/dates';
import { cn } from '@/lib/utils';

import { Avatar } from './Avatar';
import { ToggleButton } from './ToggleButton';

export interface JoinChoices {
  mic: boolean;
  camera: boolean;
  lowData: boolean;
}

/** Shows the learner their own camera before anyone else can see it. */
function Preview({ enabled, onBlocked }: { enabled: boolean; onBlocked: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const blocked = useRef(onBlocked);
  useEffect(() => {
    blocked.current = onBlocked;
  });

  useEffect(() => {
    if (!enabled) return;
    let stream: MediaStream | undefined;
    let cancelled = false;
    void (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: true });
      } catch {
        if (!cancelled) blocked.current();
        return;
      }
      // The camera may have been turned off while the browser was asking.
      if (cancelled) stream.getTracks().forEach((track) => track.stop());
      else if (video.current) video.current.srcObject = stream;
    })();
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [enabled]);

  if (!enabled) return null;
  return (
    <video
      ref={video}
      autoPlay
      muted
      playsInline
      aria-label="Your camera preview"
      className="absolute inset-0 size-full -scale-x-100 object-cover"
    />
  );
}

function status(info: Classroom) {
  if (info.state === 'ENDED') return 'Class has ended';
  if (info.state === 'CANCELLED') return 'Class cancelled';
  if (info.status === 'LIVE') return 'Class is live';
  if (info.state === 'TOO_EARLY') return `Opens ${clockTime(info.opensAt)}`;
  const when = startsIn(info.startsAt);
  return when === 'live now' ? 'Waiting for the instructor' : `Class ${when}`;
}

export function Lobby({
  info,
  userName,
  choices,
  onChange,
  onJoin,
  joining,
  error,
}: {
  info: Classroom;
  userName: string;
  choices: JoinChoices;
  onChange: (choices: JoinChoices) => void;
  onJoin: () => void;
  joining: boolean;
  error?: string;
}) {
  const [cameraError, setCameraError] = useState(false);
  const cameraOn = choices.camera && !choices.lowData;
  const canJoin = info.state === 'OPEN' && info.available && !info.removed;

  return (
    <div className="mx-auto grid w-full max-w-[1108px] items-center gap-8 px-5 py-8 lg:grid-cols-[minmax(0,640px)_minmax(0,1fr)] lg:gap-12">
      <div>
        <div className="relative flex aspect-[8/5] items-center justify-center overflow-hidden rounded-panel border border-line bg-surface">
          <Avatar name={userName} className="size-30 text-4xl" />
          <Preview
            enabled={cameraOn}
            onBlocked={() => {
              setCameraError(true);
              onChange({ ...choices, camera: false });
            }}
          />
          <p className="absolute bottom-4 left-4 rounded-pill bg-bg/80 px-3 py-1 text-[0.8125rem] font-medium">
            {userName} (you)
          </p>
        </div>
        <div className="mt-4 flex justify-center gap-2.5">
          <ToggleButton
            tone={choices.mic ? 'plain' : 'off'}
            aria-pressed={choices.mic}
            onClick={() => onChange({ ...choices, mic: !choices.mic })}
          >
            Mic {choices.mic ? 'on' : 'off'}
          </ToggleButton>
          <ToggleButton
            tone={cameraOn ? 'plain' : 'off'}
            aria-pressed={cameraOn}
            disabled={choices.lowData}
            onClick={() => {
              setCameraError(false);
              onChange({ ...choices, camera: !choices.camera });
            }}
          >
            Camera {cameraOn ? 'on' : 'off'}
          </ToggleButton>
        </div>
        {cameraError && (
          <p role="alert" className="mt-3 text-center text-sm text-warning">
            We could not open your camera. Allow it in your browser, or join without it.
          </p>
        )}
      </div>

      <div>
        <p
          suppressHydrationWarning
          className={cn(
            'inline-flex items-center gap-2 rounded-pill px-3 py-1 text-[0.8125rem] font-semibold',
            info.status === 'LIVE' && info.state === 'OPEN'
              ? 'bg-danger/15 text-danger'
              : 'bg-surface3 text-textSoft',
          )}
        >
          {info.status === 'LIVE' && info.state === 'OPEN' && (
            <span aria-hidden className="size-2 rounded-pill bg-danger" />
          )}
          {status(info)}
        </p>
        <h1 className="mt-4 text-3xl font-bold sm:text-[2.375rem]">{info.title}</h1>
        <p className="mt-4 text-[0.9375rem] text-textMuted">
          {info.courseTitle} · with {info.instructorName}. {longDate(info.startsAt)},{' '}
          {clockTime(info.startsAt)}, {info.durationMin} minutes.
          {info.recordingAvailable && ' This class is recorded.'}
        </p>

        <label className="mt-4 flex min-h-11 cursor-pointer items-center gap-2.5 text-[0.9375rem] text-textSoft">
          <input
            type="checkbox"
            checked={choices.lowData}
            onChange={(event) => onChange({ ...choices, lowData: event.target.checked })}
            className="size-[18px] accent-violet"
          />
          Low-data mode (audio and screen share only)
        </label>

        <div className="mt-3 space-y-3">
          {!info.available && <Alert>Live video is not set up on this server yet.</Alert>}
          {info.removed && <Alert>The instructor removed you from this class.</Alert>}
          {error && <Alert>{error}</Alert>}
          <Button
            block
            className="min-h-14 text-base"
            disabled={!canJoin || joining}
            onClick={onJoin}
          >
            {joining
              ? 'Joining…'
              : info.isHost && info.status !== 'LIVE'
                ? 'Start class'
                : 'Join class'}
          </Button>
          <Link
            href="/dashboard"
            className="flex min-h-11 items-center justify-center text-[0.9375rem] text-textMuted hover:text-text"
          >
            Back to dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
