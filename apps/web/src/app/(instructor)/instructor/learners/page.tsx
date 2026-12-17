import { Users } from 'lucide-react';
import type { Metadata } from 'next';

import { EmptyState } from '@/components/learn/EmptyState';
import { PageHeader } from '@/components/learn/PageHeader';
import { fullDate } from '@/lib/dates';
import { getStudioLearners } from '@/lib/studio';

export const metadata: Metadata = { title: 'Learners' };

export default async function LearnersPage() {
  const learners = await getStudioLearners();

  return (
    <>
      <PageHeader title="Learners" intro="Everyone enrolled in your courses, newest first." />
      <div className="mt-6">
        {learners.length === 0 ? (
          <EmptyState icon={Users} title="No learners yet">
            They appear here when someone enrolls in one of your courses.
          </EmptyState>
        ) : (
          <div className="overflow-x-auto rounded-card border border-line bg-surface p-5">
            <table className="w-full min-w-[640px] text-left">
              <thead className="text-[0.8125rem] text-textMuted">
                <tr className="border-b border-line">
                  {['Learner', 'Course', 'Progress', 'Enrolled'].map((heading) => (
                    <th key={heading} scope="col" className="px-2 py-3 font-medium">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {learners.map((learner) => (
                  <tr key={learner.id} className="text-[0.9375rem]">
                    <th scope="row" className="px-2 py-4 font-semibold">
                      {learner.name}
                    </th>
                    <td className="px-2">{learner.courseTitle}</td>
                    <td className="px-2">
                      {learner.completed ? 'Completed' : `${learner.percent}%`}
                    </td>
                    <td className="px-2 text-textMuted">{fullDate(learner.enrolledAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
