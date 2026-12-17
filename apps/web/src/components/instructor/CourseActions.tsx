'use client';

import type { StudioCourse } from '@nexatech/shared';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { errorMessage } from '@/components/auth/formErrors';
import { Button } from '@/components/ui/Button';
import { useStudioAction } from '@/features/useStudio';

import { StatusBadge } from './StatusBadge';

const HELP = {
  DRAFT: 'Only you can see this. Send it for review when it is ready.',
  IN_REVIEW: 'Our team is reviewing this course. Withdraw it to make changes.',
  PUBLISHED: 'Learners can see this. You can edit and add lessons, but not remove them.',
  ARCHIVED: 'This course is no longer offered.',
};

export function CourseActions({ course }: { course: StudioCourse }) {
  const action = useStudioAction();
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const base = `/courses/${course.id}`;

  return (
    <div className="rounded-card border border-line bg-surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="flex flex-wrap items-center gap-3 text-sm text-textMuted">
          <StatusBadge status={course.status} />
          {HELP[course.status]}
        </p>
        <div className="flex flex-wrap gap-3">
          {course.status === 'DRAFT' && (
            <>
              <Button
                variant="secondary"
                disabled={action.isPending}
                onClick={() => {
                  if (!confirming) return setConfirming(true);
                  action.mutate(
                    { path: base, method: 'DELETE' },
                    { onSuccess: () => router.push('/instructor/courses') },
                  );
                }}
              >
                {confirming ? 'Confirm delete' : 'Delete draft'}
              </Button>
              <Button
                disabled={action.isPending}
                onClick={() => action.mutate({ path: `${base}/submit`, method: 'POST' })}
              >
                Submit for review
              </Button>
            </>
          )}
          {course.status === 'IN_REVIEW' && (
            <Button
              variant="secondary"
              disabled={action.isPending}
              onClick={() => action.mutate({ path: `${base}/withdraw`, method: 'POST' })}
            >
              Withdraw from review
            </Button>
          )}
        </div>
      </div>
      {action.isError && (
        <p role="alert" className="mt-3 text-sm text-danger">
          {errorMessage(action.error)}
        </p>
      )}
    </div>
  );
}
