'use client';

import type { AdminUser } from '@nexatech/shared';
import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { fullDate } from '@/lib/dates';

import { ReasonDialog } from './ReasonDialog';
import { useAdminAction } from './StepUp';

const ROLE = { LEARNER: 'Learner', INSTRUCTOR: 'Instructor', ADMIN: 'Admin' } as const;

export function UsersTable({ users }: { users: AdminUser[] }) {
  const [suspending, setSuspending] = useState<AdminUser | null>(null);
  const action = useAdminAction(() => setSuspending(null));

  if (users.length === 0) return <p className="text-textMuted">No accounts match.</p>;
  return (
    <>
      {action.error && !suspending && (
        <p role="alert" className="mb-3 text-sm text-danger">
          {action.error.message}
        </p>
      )}
      <ul className="divide-y divide-line">
        {users.map((user) => (
          <li key={user.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
            <div className="min-w-0 flex-1 basis-56 [overflow-wrap:anywhere]">
              <p className="font-semibold">{user.name}</p>
              <p className="text-[0.8125rem] text-textMuted">
                {user.email}
                {!user.verified && ' · email not verified'}
              </p>
            </div>
            <p className="text-sm text-textSoft">
              {ROLE[user.role]} · joined {fullDate(user.joinedAt)}
            </p>
            {user.suspended && (
              <span className="rounded-pill bg-danger/15 px-2.5 py-1 text-xs font-semibold text-danger">
                Suspended
              </span>
            )}
            {user.role !== 'ADMIN' && (
              <Button
                variant="secondary"
                disabled={action.isPending}
                onClick={() => {
                  action.reset();
                  if (user.suspended) action.mutate({ path: `/users/${user.id}/reinstate` });
                  else setSuspending(user);
                }}
              >
                {user.suspended ? 'Reinstate' : 'Suspend'}
                <span className="sr-only"> {user.name}</span>
              </Button>
            )}
          </li>
        ))}
      </ul>
      {suspending && (
        <ReasonDialog
          title={`Suspend ${suspending.name}?`}
          description="They are signed out everywhere and cannot sign in until you reinstate them."
          label="Reason (kept in the audit log)"
          confirm="Suspend account"
          busy={action.isPending}
          error={action.error?.message}
          onClose={() => setSuspending(null)}
          onConfirm={(reason) =>
            action.mutate({ path: `/users/${suspending.id}/suspend`, body: { reason } })
          }
        />
      )}
    </>
  );
}
