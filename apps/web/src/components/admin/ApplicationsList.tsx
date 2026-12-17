'use client';

import type { AdminApplication } from '@nexatech/shared';
import { useState, type FormEvent } from 'react';

import { Avatar } from '@/components/live/Avatar';
import { Modal } from '@/components/live/Modal';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { fullDate } from '@/lib/dates';

import { ReasonDialog } from './ReasonDialog';
import { useAdminAction } from './StepUp';

interface Props {
  applications: AdminApplication[];
  paystack: boolean;
}

export function ApplicationsList({ applications, paystack }: Props) {
  if (applications.length === 0) {
    return <p className="border-t border-line pt-4 text-sm text-textMuted">No one is waiting.</p>;
  }
  return (
    <ul className="divide-y divide-line border-t border-line">
      {applications.map((application) => (
        <Application key={application.id} application={application} paystack={paystack} />
      ))}
    </ul>
  );
}

function Application({
  application,
  paystack,
}: {
  application: AdminApplication;
  paystack: boolean;
}) {
  const [dialog, setDialog] = useState<'approve' | 'decline' | null>(null);
  const [accountNumber, setAccountNumber] = useState('');
  const action = useAdminAction(() => setDialog(null));
  const base = `/applications/${application.id}`;

  function approve(event: FormEvent) {
    event.preventDefault();
    action.mutate({ path: `${base}/approve`, body: paystack ? { accountNumber } : {} });
  }
  function open(which: 'approve' | 'decline') {
    action.reset();
    setDialog(which);
  }

  return (
    <li className="pt-3.5 pb-1">
      <div className="flex flex-wrap items-center gap-3">
        <Avatar name={application.name} className="size-10 text-sm" />
        <div className="min-w-0 flex-1 leading-snug">
          <p className="font-semibold">{application.name}</p>
          <p className="text-[0.8125rem] text-textMuted">
            {application.topics.join(', ')} · applied {fullDate(application.appliedAt)}
          </p>
        </div>
        <a
          href={application.sampleVideoUrl}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="flex min-h-11 items-center text-sm font-semibold text-lime"
        >
          Watch sample video<span className="sr-only"> from {application.name}</span>
        </a>
        <div className="flex gap-2.5">
          <Button variant="secondary" onClick={() => open('decline')}>
            Decline
          </Button>
          <Button onClick={() => open('approve')}>Approve</Button>
        </div>
      </div>

      <details className="pl-[52px] text-sm">
        <summary className="min-h-11 cursor-pointer content-center text-textMuted">
          Read the application
        </summary>
        <dl className="space-y-2 pb-2 text-textSoft [overflow-wrap:anywhere] [&_dt]:text-textMuted">
          <div>
            <dt>Email</dt>
            <dd>{application.email}</dd>
          </div>
          <div>
            <dt>Headline and bio</dt>
            <dd>
              {application.headline}. {application.bio}
            </dd>
          </div>
          <div>
            <dt>Course idea</dt>
            <dd>{application.courseIdea}</dd>
          </div>
          <div>
            <dt>Portfolio</dt>
            <dd>
              <a
                href={application.portfolioUrl}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="underline"
              >
                {application.portfolioUrl}
              </a>
            </dd>
          </div>
          <div>
            <dt>Payout account</dt>
            <dd>
              {application.accountName}, {application.bankName} ••••{application.bankLast4}
            </dd>
          </div>
        </dl>
      </details>

      {dialog === 'approve' && (
        <Modal title={`Approve ${application.name}?`} onClose={() => setDialog(null)}>
          <form onSubmit={approve} noValidate className="mt-3 space-y-4">
            <p className="text-sm text-textMuted">
              They will be able to create courses and teach.
              {paystack
                ? ' Enter the full account number to create their payout subaccount. It is sent to Paystack and not stored.'
                : ' Paystack is not configured, so no payout subaccount will be created.'}
            </p>
            {paystack && (
              <Field
                label={`Account number ending ${application.bankLast4}`}
                inputMode="numeric"
                autoComplete="off"
                maxLength={10}
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value.trim())}
              />
            )}
            {action.error && (
              <p role="alert" className="text-sm text-danger">
                {action.error.message}
              </p>
            )}
            <div className="flex justify-end gap-2.5">
              <Button variant="secondary" onClick={() => setDialog(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={action.isPending}>
                Approve instructor
              </Button>
            </div>
          </form>
        </Modal>
      )}
      {dialog === 'decline' && (
        <ReasonDialog
          title={`Decline ${application.name}?`}
          description="They are emailed your reason, so write it to them."
          label="Reason"
          confirm="Decline application"
          busy={action.isPending}
          error={action.error?.message}
          onClose={() => setDialog(null)}
          onConfirm={(reason) => action.mutate({ path: `${base}/decline`, body: { reason } })}
        />
      )}
    </li>
  );
}
