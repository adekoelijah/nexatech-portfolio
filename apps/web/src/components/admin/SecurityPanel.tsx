'use client';

import { recoveryCodesSchema } from '@nexatech/shared';
import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { clockTime, fullDate } from '@/lib/dates';

import { RecoveryCodes } from './SecondFactor';
import { useAdminAction } from './StepUp';

interface Session {
  id: string;
  device: string;
  ip: string;
  lastSeenAt: string;
  current: boolean;
}

export function SecurityPanel({ sessions }: { sessions: Session[] }) {
  const [codes, setCodes] = useState<string[]>();
  const regenerate = useAdminAction<{ recoveryCodes: string[] }>((data) =>
    setCodes(data.recoveryCodes),
  );
  const end = useAdminAction();

  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm text-textMuted">
          Two-step sign-in is on. The console locks after 15 minutes without use, and after 8 hours.
        </p>
        <Button
          variant="secondary"
          className="mt-3"
          disabled={regenerate.isPending}
          onClick={() =>
            regenerate.mutate({ path: '/security/recovery-codes', schema: recoveryCodesSchema })
          }
        >
          New recovery codes
        </Button>
        {codes && (
          <div className="mt-3 space-y-2">
            <p className="text-sm text-warning">The old codes no longer work. Save these now.</p>
            <RecoveryCodes codes={codes} />
          </div>
        )}
        {(regenerate.error ?? end.error) && (
          <p role="alert" className="mt-2 text-sm text-danger">
            {(regenerate.error ?? end.error)?.message}
          </p>
        )}
      </div>
      <div>
        <h3 className="font-semibold">Signed-in admin devices</h3>
        <ul className="mt-2 divide-y divide-line">
          {sessions.map((session) => (
            <li key={session.id} className="flex items-center justify-between gap-3 py-2.5">
              <p className="min-w-0 text-sm">
                <span className="block truncate">{session.device}</span>
                <span className="text-textMuted">
                  {session.ip} · active {fullDate(session.lastSeenAt)},{' '}
                  {clockTime(session.lastSeenAt)}
                </span>
              </p>
              {session.current ? (
                <span className="text-sm text-lime">This device</span>
              ) : (
                <Button
                  variant="secondary"
                  onClick={() =>
                    end.mutate({ path: `/security/sessions/${session.id}`, method: 'DELETE' })
                  }
                >
                  End
                </Button>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
