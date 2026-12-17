import type { Metadata } from 'next';

import { AssignmentList } from '@/components/learn/AssignmentList';
import { PageHeader } from '@/components/learn/PageHeader';
import { getDashboard } from '@/lib/dashboard';

export const metadata: Metadata = { title: 'Assignments' };

export default async function AssignmentsPage() {
  const { assignments } = await getDashboard();

  return (
    <>
      <PageHeader
        title="Assignments"
        intro="Send your GitHub repository and an instructor will review it."
      />
      <div className="mt-8 max-w-3xl rounded-card border border-line bg-surface p-5 sm:p-6">
        <AssignmentList items={assignments} />
      </div>
    </>
  );
}
