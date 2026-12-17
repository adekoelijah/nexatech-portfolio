'use client';

import { VideoTrack, type TrackReference } from '@livekit/components-react';
import { Hand, MicOff } from 'lucide-react';

import { cn } from '@/lib/utils';

import { Avatar } from './Avatar';
import type { Person } from './useRoomState';

const label = (person: Person) =>
  `${person.name}${person.isLocal ? ' (you)' : person.isHost ? ' · Instructor' : ''}`;

/** The shared screen if there is one, otherwise the person to look at. */
export function Stage({
  focus,
  screen,
  handRaised,
}: {
  focus: Person | undefined;
  screen: TrackReference | undefined;
  handRaised: boolean;
}) {
  return (
    <div className="relative flex min-h-48 flex-1 items-center justify-center overflow-hidden rounded-card border border-line bg-surface">
      {screen ? (
        <VideoTrack trackRef={screen} className="absolute inset-0 size-full object-contain" />
      ) : focus?.camera ? (
        <VideoTrack
          trackRef={focus.camera}
          className={cn('absolute inset-0 size-full object-cover', focus.isLocal && '-scale-x-100')}
        />
      ) : (
        focus && <Avatar name={focus.name} className="size-30 text-4xl" />
      )}
      {(screen || focus) && (
        <p className="absolute bottom-4 left-4 rounded-pill bg-bg/80 px-3 py-1 text-[0.8125rem] font-medium">
          {screen ? `${screen.participant.name || 'Instructor'} · screen` : focus && label(focus)}
        </p>
      )}
      {handRaised && (
        <p className="absolute top-4 right-4 flex items-center gap-2 rounded-pill bg-lime px-3 py-1 text-[0.8125rem] font-semibold text-bg">
          <Hand aria-hidden className="size-4" /> Your hand is raised
        </p>
      )}
    </div>
  );
}

const MAX_TILES = 12;

export function ParticipantStrip({ people }: { people: Person[] }) {
  // The instructor first, then raised hands, so the important tiles are never cut off.
  const ordered = [...people].sort(
    (a, b) => Number(b.isHost) - Number(a.isHost) || (a.handAt ?? 1e15) - (b.handAt ?? 1e15),
  );
  const hidden = ordered.length - MAX_TILES;

  return (
    <ul aria-label="Participants on video" className="flex shrink-0 gap-3 overflow-x-auto pb-1">
      {ordered.slice(0, MAX_TILES).map((person) => (
        <li
          key={person.identity}
          className={cn(
            'relative flex h-[104px] w-40 shrink-0 items-center justify-center overflow-hidden rounded-input border bg-surface',
            person.isSpeaking ? 'border-lime ring-2 ring-lime ring-inset' : 'border-line',
          )}
        >
          {person.camera ? (
            <VideoTrack
              trackRef={person.camera}
              className={cn('size-full object-cover', person.isLocal && '-scale-x-100')}
            />
          ) : (
            <Avatar name={person.name} className="size-11 text-sm" />
          )}
          <p className="absolute right-1.5 bottom-1.5 left-1.5 flex items-center gap-1 rounded-pill bg-bg/80 px-2 py-0.5 text-xs">
            {!person.micOn && <MicOff aria-label="Muted" className="size-3 shrink-0 text-danger" />}
            <span className="truncate">{person.isLocal ? 'You' : person.name}</span>
            {person.handAt && (
              <Hand aria-label="Hand raised" className="ml-auto size-3 shrink-0 text-lime" />
            )}
          </p>
        </li>
      ))}
      {hidden > 0 && (
        <li className="flex h-[104px] w-24 shrink-0 items-center justify-center rounded-input border border-line text-sm text-textMuted">
          +{hidden} more
        </li>
      )}
    </ul>
  );
}
