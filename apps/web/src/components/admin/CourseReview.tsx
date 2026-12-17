'use client';

import type { AdminCourse } from '@nexatech/shared';
import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { naira } from '@/lib/forms';

import { ReasonDialog } from './ReasonDialog';
import { useAdminAction } from './StepUp';

export function CourseReview({ course }: { course: AdminCourse }) {
  const [returning, setReturning] = useState(false);
  const action = useAdminAction(() => setReturning(false));
  const base = `/courses/${course.id}`;

  return (
    <article className="rounded-card border border-line bg-surface p-5 [overflow-wrap:anywhere]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-xl font-bold">{course.title}</h2>
          <p className="mt-1 text-sm text-textMuted">
            {course.instructor} · {course.priceNgn ? naira(course.priceNgn) : 'Free'}
          </p>
        </div>
        <div className="flex gap-2.5">
          <Button
            variant="secondary"
            onClick={() => {
              action.reset();
              setReturning(true);
            }}
          >
            Send back
          </Button>
          <Button
            disabled={action.isPending}
            onClick={() => action.mutate({ path: `${base}/publish` })}
          >
            Publish
          </Button>
        </div>
      </div>
      {action.error && !returning && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {action.error.message}
        </p>
      )}
      <p className="mt-3 text-textSoft">{course.summary}</p>
      <details className="mt-2 text-sm">
        <summary className="min-h-11 cursor-pointer content-center text-textMuted">
          Read the description and lessons
        </summary>
        <p className="whitespace-pre-line text-textSoft">{course.description}</p>
        <ol className="mt-3 space-y-2">
          {course.modules.map((module, i) => (
            <li key={i}>
              <p className="font-semibold">{module.title}</p>
              <ul className="list-disc pl-5 text-textMuted">
                {module.lessons.map((lesson, j) => (
                  <li key={j}>{lesson}</li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </details>
      {returning && (
        <ReasonDialog
          title="Send back for changes?"
          description="The course returns to draft and the instructor is told why."
          label="What needs to change"
          confirm="Send back"
          busy={action.isPending}
          error={action.error?.message}
          onClose={() => setReturning(false)}
          onConfirm={(reason) => action.mutate({ path: `${base}/return`, body: { reason } })}
        />
      )}
    </article>
  );
}
