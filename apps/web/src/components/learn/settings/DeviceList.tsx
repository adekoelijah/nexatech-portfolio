'use client';

import type { Account } from '@nexatech/shared';
import { Monitor, Smartphone } from 'lucide-react';
import { useRouter } from 'next/navigation';

import { errorMessage } from '@/components/auth/formErrors';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { useRevokeSessions } from '@/features/useAccount';
import { fullDate } from '@/lib/dates';

export function DeviceList({ sessions }: { sessions: Account['sessions'] }) {
  const revoke = useRevokeSessions();
  const router = useRouter();
  const signOut = (id?: string) => revoke.mutate(id, { onSuccess: () => router.refresh() });
  const others = sessions.filter((session) => !session.current);

  return (
    <div className="space-y-4">
      <ul className="divide-y divide-line">
        {sessions.map((session) => {
          const Icon = /iPhone|iPad|Android/.test(session.device) ? Smartphone : Monitor;
          return (
            <li key={session.id} className="flex items-center gap-3 py-3 first:pt-0">
              <Icon aria-hidden className="size-5 shrink-0 text-textMuted" />
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{session.device}</span>
                <span className="block text-[0.8125rem] text-textMuted">
                  {session.current
                    ? 'This device'
                    : `Last active ${fullDate(session.lastActiveAt)}`}
                </span>
              </span>
              {session.current ? (
                <span className="rounded-pill bg-lime/15 px-2.5 py-1 text-xs font-semibold text-lime">
                  Active now
                </span>
              ) : (
                <button
                  type="button"
                  disabled={revoke.isPending}
                  onClick={() => signOut(session.id)}
                  className="min-h-11 cursor-pointer text-sm font-semibold text-danger hover:opacity-80 disabled:opacity-50"
                >
                  Sign out<span className="sr-only"> {session.device}</span>
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {revoke.isError && <Alert>{errorMessage(revoke.error)}</Alert>}
      {others.length > 0 && (
        <Button variant="secondary" disabled={revoke.isPending} onClick={() => signOut()}>
          Sign out all other devices
        </Button>
      )}
    </div>
  );
}
