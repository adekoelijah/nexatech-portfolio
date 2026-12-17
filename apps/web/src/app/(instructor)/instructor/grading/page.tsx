import { SquareCheckBig } from 'lucide-react';
import type { Metadata } from 'next';

import { GradeCard } from '@/components/instructor/GradeCard';
import { Panel } from '@/components/instructor/Panel';
import { EmptyState } from '@/components/learn/EmptyState';
import { PageHeader } from '@/components/learn/PageHeader';
import { getStudioSubmissions } from '@/lib/studio';
import { cn } from '@/lib/utils';

export const metadata: Metadata = { title: 'Grading' };

export default async function GradingPage() {
  const { waiting, graded } = await getStudioSubmissions();

  return (
    <>
      <PageHeader title="Grading" intro="Oldest first. Learners are told as soon as you grade." />
      <div className="mt-6 space-y-6">
        {waiting.length === 0 ? (
          <EmptyState icon={SquareCheckBig} title="Nothing to grade">
            New project submissions appear here.
          </EmptyState>
        ) : (
          <ul className="space-y-4">
            {waiting.map((submission) => (
              <GradeCard key={submission.id} submission={submission} />
            ))}
          </ul>
        )}
        {graded.length > 0 && (
          <Panel title="Recently graded">
            <ul className="divide-y divide-line">
              {graded.map((item) => (
                <li key={item.id} className="flex flex-wrap justify-between gap-2 py-3">
                  <span className="min-w-0">
                    <span className="block font-medium">
                      {item.learnerName} · {item.lessonTitle}
                    </span>
                    {item.feedback && (
                      <span className="block text-sm text-textMuted">{item.feedback}</span>
                    )}
                  </span>
                  <span
                    className={cn(
                      'h-fit rounded-pill px-2.5 py-1 text-xs font-semibold',
                      item.status === 'PASSED'
                        ? 'bg-lime/15 text-lime'
                        : 'bg-warning/15 text-warning',
                    )}
                  >
                    {item.status === 'PASSED' ? 'Passed' : 'Changes asked'}
                  </span>
                </li>
              ))}
            </ul>
          </Panel>
        )}
      </div>
    </>
  );
}
