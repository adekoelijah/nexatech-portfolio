'use client';

import { submitAssignmentSchema, type Dashboard } from '@nexatech/shared';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';

import { errorMessage } from '@/components/auth/formErrors';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { useSubmitAssignment } from '@/features/useLearning';
import { dayName } from '@/lib/dates';
import { cn } from '@/lib/utils';

type Assignment = Dashboard['assignments'][number];

function Row({ item }: { item: Assignment }) {
  const [open, setOpen] = useState(false);
  const [repoUrl, setRepoUrl] = useState('');
  const [error, setError] = useState<string>();
  const submit = useSubmitAssignment();
  const router = useRouter();
  const canSubmit = item.status === 'TO_SUBMIT' || item.status === 'NEEDS_WORK';

  function send(event: FormEvent) {
    event.preventDefault();
    const parsed = submitAssignmentSchema.safeParse({ lessonId: item.lessonId, repoUrl });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message);
      return;
    }
    setError(undefined);
    submit.mutate(parsed.data, {
      onSuccess: () => router.refresh(),
      onError: (failure) => setError(errorMessage(failure)),
    });
  }

  const detail = {
    TO_SUBMIT: item.dueAt ? `Due ${dayName(item.dueAt)}` : 'Not submitted yet',
    NEEDS_WORK: 'Needs work · submit again',
    SUBMITTED: 'Submitted for review',
    PASSED: 'Reviewed · passed',
  }[item.status];

  return (
    <li className="rounded-input bg-bg p-3.5">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-medium">{item.title}</p>
          <p className={cn('text-sm', canSubmit ? 'text-warning' : 'text-textMuted')}>{detail}</p>
        </div>
        {canSubmit ? (
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
            className="min-h-11 shrink-0 cursor-pointer text-sm font-semibold text-lime hover:opacity-80"
          >
            {open ? 'Close' : 'Submit →'}
            <span className="sr-only"> {item.title}</span>
          </button>
        ) : (
          <span
            className={cn(
              'shrink-0 rounded-pill px-2.5 py-1 text-xs font-semibold',
              item.status === 'PASSED' ? 'bg-lime/15 text-lime' : 'bg-surface3 text-textSoft',
            )}
          >
            {item.status === 'PASSED' ? 'Passed' : 'In review'}
          </span>
        )}
      </div>
      {item.feedback && (
        <p className="mt-2 border-l-2 border-violet pl-3 text-sm text-textSoft">{item.feedback}</p>
      )}
      {open && canSubmit && (
        <form onSubmit={send} noValidate className="mt-3 space-y-3">
          <Field
            label="GitHub repository link"
            type="url"
            placeholder="https://github.com/you/project"
            value={repoUrl}
            onChange={(event) => setRepoUrl(event.target.value)}
            error={error}
          />
          <Button type="submit" variant="academy" block disabled={submit.isPending}>
            {submit.isPending ? 'Sending...' : 'Submit for review'}
          </Button>
        </form>
      )}
    </li>
  );
}

export function AssignmentList({ items }: { items: Assignment[] }) {
  if (items.length === 0) {
    return <p className="text-sm text-textMuted">No assignments are waiting for you.</p>;
  }
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <Row key={item.lessonId} item={item} />
      ))}
    </ul>
  );
}
