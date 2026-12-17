'use client';

import { submitAssignmentSchema, type LessonView } from '@nexatech/shared';
import { Check } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useTransition, type FormEvent } from 'react';

import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { ApiRequestError } from '@/lib/api';
import { fullDate } from '@/lib/dates';
import { submitWork } from '@/lib/lessons.client';

type Errors = Partial<Record<'repoUrl' | 'liveUrl', string>>;

export function AssignmentTab({ view }: { view: LessonView }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [errors, setErrors] = useState<Errors>({});
  const [failure, setFailure] = useState<string>();
  const { submission, lesson, access } = view;

  if (lesson.type !== 'ASSIGNMENT') return null;
  if (access === 'PREVIEW') {
    return <p className="text-textMuted">Enroll in this course to submit your work.</p>;
  }

  // New work can be sent when nothing is waiting, or when the last attempt needs changes.
  const canSubmit = !submission || submission.status === 'NEEDS_WORK';

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const live = String(form.get('liveUrl') ?? '').trim();
    const input = {
      lessonId: lesson.id,
      repoUrl: String(form.get('repoUrl') ?? ''),
      ...(live && { liveUrl: live }),
    };
    const parsed = submitAssignmentSchema.safeParse(input);
    if (!parsed.success) {
      const next: Errors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (key === 'repoUrl' || key === 'liveUrl') next[key] ??= issue.message;
      }
      setErrors(next);
      // The first field with a problem gets focus.
      event.currentTarget
        .querySelector<HTMLInputElement>(`[name="${Object.keys(next)[0]}"]`)
        ?.focus();
      return;
    }
    setErrors({});
    setFailure(undefined);
    start(async () => {
      try {
        await submitWork(lesson.id, parsed.data.repoUrl, parsed.data.liveUrl);
        router.refresh();
      } catch (caught) {
        if (caught instanceof ApiRequestError && caught.fields) {
          setErrors({ repoUrl: caught.fields.repoUrl, liveUrl: caught.fields.liveUrl });
        } else {
          setFailure(
            caught instanceof ApiRequestError ? caught.message : 'We could not send your work.',
          );
        }
      }
    });
  }

  return (
    <div className="max-w-[70ch] space-y-5">
      {submission?.status === 'SUBMITTED' && (
        <div role="status" className="rounded-card border border-lime/30 bg-lime/10 p-5">
          <p className="flex items-center gap-2 font-semibold text-lime">
            <Check aria-hidden className="size-5" /> Submitted for review
          </p>
          <p className="mt-1 text-textSoft">
            Sent on {fullDate(submission.submittedAt)}. Your instructor will give feedback here.
          </p>
        </div>
      )}
      {submission?.status === 'PASSED' && (
        <div role="status" className="rounded-card border border-lime/30 bg-lime/10 p-5">
          <p className="flex items-center gap-2 font-semibold text-lime">
            <Check aria-hidden className="size-5" /> Passed
          </p>
          {submission.feedback && <p className="mt-1 text-textSoft">{submission.feedback}</p>}
        </div>
      )}
      {submission?.status === 'NEEDS_WORK' && (
        <div role="status" className="rounded-card border border-warning/40 bg-warning/10 p-5">
          <p className="font-semibold text-warning">Your instructor asked for changes</p>
          {submission.feedback && <p className="mt-1 text-textSoft">{submission.feedback}</p>}
        </div>
      )}
      {submission && (
        <dl className="space-y-2 text-[0.9375rem]">
          <div className="flex flex-wrap gap-x-3">
            <dt className="text-textMuted">Repository</dt>
            <dd className="[overflow-wrap:anywhere]">{submission.repoUrl}</dd>
          </div>
          {submission.liveUrl && (
            <div className="flex flex-wrap gap-x-3">
              <dt className="text-textMuted">Live demo</dt>
              <dd className="[overflow-wrap:anywhere]">{submission.liveUrl}</dd>
            </div>
          )}
        </dl>
      )}

      {canSubmit && (
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          {failure && <Alert>{failure}</Alert>}
          <Field
            name="repoUrl"
            type="url"
            label="GitHub repository link"
            placeholder="https://github.com/you/project"
            error={errors.repoUrl}
            autoComplete="off"
          />
          <Field
            name="liveUrl"
            type="url"
            label="Live demo link (optional)"
            placeholder="https://your-project.vercel.app"
            error={errors.liveUrl}
            autoComplete="off"
          />
          <Button type="submit" variant="academy" disabled={pending}>
            {pending ? 'Sending…' : submission ? 'Submit again' : 'Submit for review'}
          </Button>
        </form>
      )}
    </div>
  );
}
