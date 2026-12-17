import type { Metadata } from 'next';
import Link from 'next/link';

import { CourseTable } from '@/components/instructor/CourseTable';
import { PageHeader } from '@/components/learn/PageHeader';
import { Button } from '@/components/ui/Button';
import { getStudioCourses } from '@/lib/studio';

export const metadata: Metadata = { title: 'My courses · Instructor' };

export default async function InstructorCoursesPage() {
  const courses = await getStudioCourses();
  return (
    <>
      <PageHeader title="My courses" intro="Open a course to edit its details and lessons.">
        <Button asChild className="min-h-12">
          <Link href="/instructor/courses/new">+ New course</Link>
        </Button>
      </PageHeader>
      <div className="mt-6 rounded-card border border-line bg-surface p-5">
        <CourseTable courses={courses} />
      </div>
    </>
  );
}
