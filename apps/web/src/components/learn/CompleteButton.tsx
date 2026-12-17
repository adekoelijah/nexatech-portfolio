'use client';

import { QUIZ_PASS_PERCENT, type LessonView } from '@nexatech/shared';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';

import { Button } from '@/components/ui/Button';
import { ApiRequestError } from '@/lib/api';
import { afterCompletion, completeLesson } from '@/lib/lessons.client';

/** Lessons finished by pressing a button. Quizzes and assignments finish when they are passed. */
const MANUAL = new Set(['VIDEO', 'TEXT', 'REPLAY', 'LIVE']);

export function CompleteButton({ view }: { view: LessonView }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const { course, lesson, completed, next, access } = view;

  if (access === 'PREVIEW') {
    return (
      <Button asChild variant="academy">
        <Link href={`/courses/${course.slug}`}>Enroll to track progress</Link>
      </Button>
    );
  }

  const nextHref = next ? `/learn/${course.slug}/${next.id}` : '/dashboard';

  if (!MANUAL.has(lesson.type)) {
    // The quiz or the instructor decides. Until then there is nothing to press.
    return completed ? (
      <Button asChild>
        <Link href={nextHref}>{next ? 'Next lesson →' : 'Back to dashboard'}</Link>
      </Button>
    ) : (
      <p className="max-w-[28ch] text-[0.8125rem] text-textMuted">
        {lesson.type === 'QUIZ'
          ? `Score ${QUIZ_PASS_PERCENT}% or more to complete this lesson.`
          : 'Completes when your instructor passes your work.'}
      </p>
    );
  }

  if (completed) {
    return (
      <Button asChild>
        <Link href={nextHref}>{next ? 'Next lesson →' : 'Back to dashboard'}</Link>
      </Button>
    );
  }

  function finish() {
    setError(undefined);
    start(async () => {
      try {
        router.push(afterCompletion(course.slug, await completeLesson(course.slug, lesson.id)));
      } catch (caught) {
        setError(
          caught instanceof ApiRequestError ? caught.message : 'We could not save that. Try again.',
        );
      }
    });
  }

  return (
    <div className="flex flex-col items-end gap-1.5">
      <Button onClick={finish} disabled={pending}>
        {pending ? 'Saving…' : next ? 'Mark complete and continue →' : 'Mark complete and finish'}
      </Button>
      <p role="alert" className="text-sm text-danger">
        {error}
      </p>
    </div>
  );
}
