'use client';

import type { Classroom, ClassToken } from '@nexatech/shared';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useState } from 'react';

import { errorMessage } from '@/components/auth/formErrors';
import { Button } from '@/components/ui/Button';
import { useClassroomInfo, useJoinClass } from '@/features/useClassroom';

import type { LeaveReason } from './LiveRoom';
import { Lobby, type JoinChoices } from './Lobby';

// The video library is only downloaded once someone joins.
const LiveRoom = dynamic(() => import('./LiveRoom').then((m) => m.LiveRoom), {
  ssr: false,
  loading: () => (
    <p role="status" className="flex min-h-dvh items-center justify-center text-textMuted">
      Connecting…
    </p>
  ),
});

const LEFT: Record<LeaveReason, { title: string; text: string }> = {
  left: { title: 'You left the class', text: 'You can rejoin while the class is running.' },
  ended: { title: 'The class has ended', text: 'Thanks for joining.' },
  removed: { title: 'You were removed', text: 'The instructor removed you from this class.' },
  elsewhere: {
    title: 'You joined from somewhere else',
    text: 'This class is open on another tab or device.',
  },
  failed: {
    title: 'We could not connect you',
    text: 'The video service did not answer. Check your internet connection and try again.',
  },
  lost: {
    title: 'The connection was lost',
    text: 'Check your internet connection, then join again. Low-data mode can help.',
  },
};

export function ClassroomApp({ initial, userName }: { initial: Classroom; userName: string }) {
  const { data: info, refetch } = useClassroomInfo(initial);
  const [choices, setChoices] = useState<JoinChoices>({ mic: false, camera: true, lowData: false });
  const [join, setJoin] = useState<ClassToken | null>(null);
  const [left, setLeft] = useState<LeaveReason | null>(null);
  const token = useJoinClass(info.id);

  if (join) {
    return (
      <LiveRoom
        info={info}
        join={join}
        choices={choices}
        onLeave={(reason) => {
          setJoin(null);
          setLeft(reason);
          void refetch();
        }}
      />
    );
  }

  if (left) {
    const canRejoin = left !== 'removed' && left !== 'ended' && info.state === 'OPEN';
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center px-5 text-center">
        <h1 className="text-3xl font-bold">{LEFT[left].title}</h1>
        <p className="mt-3 text-textMuted">{LEFT[left].text}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {canRejoin && <Button onClick={() => setLeft(null)}>Rejoin</Button>}
          <Button asChild variant="secondary">
            <Link href="/dashboard">Back to dashboard</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh items-center">
      <Lobby
        info={info}
        userName={userName}
        choices={choices}
        onChange={setChoices}
        joining={token.isPending}
        error={token.isError ? errorMessage(token.error) : undefined}
        onJoin={() => token.mutate(undefined, { onSuccess: setJoin })}
      />
    </div>
  );
}
