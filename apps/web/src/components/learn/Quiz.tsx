'use client';

import type { LessonView, QuizResult } from '@nexatech/shared';
import { Check, X } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';

import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { ApiRequestError } from '@/lib/api';
import { afterCompletion, submitQuiz } from '@/lib/lessons.client';
import { cn } from '@/lib/utils';

export function Quiz({ view }: { view: LessonView }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const quiz = view.content.quiz;
  const [answers, setAnswers] = useState<(number | undefined)[]>([]);
  const [result, setResult] = useState<QuizResult>();
  const [error, setError] = useState<string>();

  if (!quiz) {
    return (
      <div className="rounded-card border border-line bg-surface p-6">
        <p className="font-semibold">This quiz has no questions yet.</p>
        <p className="mt-1 text-textMuted">Your instructor is still writing it. Check back soon.</p>
      </div>
    );
  }
  if (view.access === 'PREVIEW') {
    return (
      <div className="rounded-card border border-line bg-surface p-6">
        <p className="font-semibold">Enroll in this course to take the quiz.</p>
      </div>
    );
  }

  const complete = quiz.questions.every((_, index) => answers[index] !== undefined);

  function submit() {
    setError(undefined);
    start(async () => {
      try {
        setResult(
          await submitQuiz(
            view.lesson.id,
            answers.map((a) => a ?? 0),
          ),
        );
        router.refresh();
      } catch (caught) {
        setError(
          caught instanceof ApiRequestError ? caught.message : 'We could not mark your answers.',
        );
      }
    });
  }

  return (
    <div className="max-w-[70ch] space-y-6">
      <p className="text-textSoft">
        {quiz.questions.length} questions. Score {quiz.passPercent}% or more to pass. You can try
        again as many times as you like.
        {quiz.best !== null && (
          <>
            {' '}
            Your best score is <strong className="text-text">{quiz.best}%</strong>.
          </>
        )}
      </p>

      {result && (
        <div
          role="status"
          className={cn(
            'rounded-card border p-5',
            result.passed ? 'border-lime/30 bg-lime/10' : 'border-warning/40 bg-warning/10',
          )}
        >
          <p className={cn('font-semibold', result.passed ? 'text-lime' : 'text-warning')}>
            {result.passed ? 'You passed' : 'Not quite yet'}: {result.correct} of {result.total}{' '}
            correct ({result.score}%)
          </p>
          {result.passed ? (
            <Button asChild className="mt-3">
              <Link
                href={
                  result.completion
                    ? afterCompletion(view.course.slug, result.completion)
                    : '/dashboard'
                }
              >
                {result.completion?.certificate
                  ? 'See your certificate →'
                  : result.completion?.next
                    ? 'Next lesson →'
                    : 'Back to dashboard'}
              </Link>
            </Button>
          ) : (
            <Button
              variant="secondary"
              className="mt-3"
              onClick={() => {
                setResult(undefined);
                setAnswers([]);
              }}
            >
              Try again
            </Button>
          )}
        </div>
      )}

      {error && <Alert>{error}</Alert>}

      <ol className="space-y-6">
        {quiz.questions.map((question, index) => (
          <li key={question.prompt}>
            <fieldset disabled={Boolean(result)} className="min-w-0">
              <legend className="font-display text-lg font-semibold">
                <span className="mr-2 font-mono text-textMuted">{index + 1}.</span>
                {question.prompt}
              </legend>
              <div className="mt-3 space-y-2">
                {question.options.map((option, optionIndex) => {
                  const picked = answers[index] === optionIndex;
                  return (
                    <label
                      key={option}
                      className={cn(
                        'flex min-h-12 cursor-pointer items-center gap-3 rounded-input border px-4 py-2.5',
                        picked
                          ? 'border-violet bg-violet/15'
                          : 'border-line bg-surface hover:border-lineStrong',
                      )}
                    >
                      <input
                        type="radio"
                        name={`question-${index}`}
                        checked={picked}
                        onChange={() =>
                          setAnswers((current) => {
                            const next = [...current];
                            next[index] = optionIndex;
                            return next;
                          })
                        }
                        className="size-[18px] accent-violet"
                      />
                      <span>{option}</span>
                    </label>
                  );
                })}
              </div>
              {result && (
                <p
                  className={cn(
                    'mt-2 flex items-center gap-1.5 text-sm font-semibold',
                    result.results[index] ? 'text-lime' : 'text-danger',
                  )}
                >
                  {result.results[index] ? (
                    <Check aria-hidden className="size-4" />
                  ) : (
                    <X aria-hidden className="size-4" />
                  )}
                  {result.results[index] ? 'Correct' : 'Not correct'}
                </p>
              )}
            </fieldset>
          </li>
        ))}
      </ol>

      {!result && (
        <Button onClick={submit} disabled={!complete || pending}>
          {pending ? 'Marking…' : 'Check my answers'}
        </Button>
      )}
    </div>
  );
}
