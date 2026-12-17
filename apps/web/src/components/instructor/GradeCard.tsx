'use client';

import { gradeSchema, type StudioSubmission } from '@nexatech/shared';
import { ExternalLink } from 'lucide-react';
import { useState, type ChangeEvent } from 'react';

import { errorMessage } from '@/components/auth/formErrors';
import { Avatar } from '@/components/live/Avatar';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Select';
import { useStudioAction } from '@/features/useStudio';
import { fullDate } from '@/lib/dates';
import { fieldErrors } from '@/lib/forms';

export function GradeCard({ submission }: { submission: StudioSubmission }) {
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState<string>();
  const grade = useStudioAction();

  function send(status: 'PASSED' | 'NEEDS_WORK') {
    const parsed = gradeSchema.safeParse({ status, feedback });
    if (!parsed.success) return setError(fieldErrors(parsed.error).feedback);
    setError(undefined);
    grade.mutate({
      path: `/submissions/${submission.id}/grade`,
      method: 'POST',
      body: parsed.data,
    });
  }

  return (
    <li className="rounded-card border border-line bg-surface p-5">
      <div className="flex flex-wrap items-center gap-3">
        <Avatar name={submission.learnerName} className="size-10 text-sm" />
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold">{submission.learnerName}</h3>
          <p className="text-sm text-textMuted">
            {submission.lessonTitle} · {submission.courseTitle} · sent{' '}
            {fullDate(submission.submittedAt)}
          </p>
        </div>
        <Button asChild variant="secondary">
          {/* A link the learner typed: no access to this window or where it came from. */}
          <a href={submission.repoUrl} target="_blank" rel="noopener noreferrer">
            Open repository <ExternalLink aria-hidden className="size-4" />
          </a>
        </Button>
      </div>
      <div className="mt-4 space-y-3">
        <Textarea
          label={`Feedback for ${submission.learnerName}`}
          className="min-h-24"
          value={feedback}
          onChange={(event: ChangeEvent<HTMLTextAreaElement>) => setFeedback(event.target.value)}
          error={error}
        />
        {grade.isError && <Alert>{errorMessage(grade.error)}</Alert>}
        <div className="flex flex-wrap gap-3">
          <Button disabled={grade.isPending} onClick={() => send('PASSED')}>
            Pass
          </Button>
          <Button variant="secondary" disabled={grade.isPending} onClick={() => send('NEEDS_WORK')}>
            Ask for changes
          </Button>
        </div>
      </div>
    </li>
  );
}
