import type { Metadata } from 'next';

import { CourseForm } from '@/components/instructor/CourseForm';
import { PageHeader } from '@/components/learn/PageHeader';
import { getTracks } from '@/lib/studio';

export const metadata: Metadata = { title: 'New course' };

export default async function NewCoursePage() {
  const tracks = await getTracks();
  return (
    <>
      <PageHeader title="New course" intro="Start with the basics. You add lessons next." />
      <div className="mt-6 max-w-2xl rounded-card border border-line bg-surface p-5 sm:p-6">
        {tracks.length > 0 ? (
          <CourseForm tracks={tracks} />
        ) : (
          <p className="text-textMuted">No tracks exist yet. Ask an admin to add one.</p>
        )}
      </div>
    </>
  );
}
