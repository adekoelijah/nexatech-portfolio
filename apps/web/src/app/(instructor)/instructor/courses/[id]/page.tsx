import type { Metadata } from 'next';
import Link from 'next/link';

import { CourseActions } from '@/components/instructor/CourseActions';
import { CourseForm } from '@/components/instructor/CourseForm';
import { OutlineEditor } from '@/components/instructor/OutlineEditor';
import { Panel } from '@/components/instructor/Panel';
import { getStudioCourse, getTracks } from '@/lib/studio';

export const metadata: Metadata = { title: 'Edit course' };

export default async function EditCoursePage({ params }: PageProps<'/instructor/courses/[id]'>) {
  const { id } = await params;
  const [course, tracks] = await Promise.all([getStudioCourse(id), getTracks()]);
  const locked = course.status === 'IN_REVIEW' || course.status === 'ARCHIVED';

  return (
    <>
      <Link
        href="/instructor/courses"
        className="inline-flex min-h-11 items-center text-sm text-textMuted hover:text-text"
      >
        ← All courses
      </Link>
      <h1 className="mt-1 text-3xl font-bold">{course.title}</h1>
      <p className="mt-1 text-sm text-textMuted">
        {course.learners} {course.learners === 1 ? 'learner' : 'learners'}
      </p>
      <div className="mt-5">
        {/* Keyed by status, so the forms start again when it changes. */}
        <CourseActions key={course.status} course={course} />
      </div>
      <div className="mt-5 grid items-start gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Panel title="Lessons">
          <OutlineEditor key={course.status} course={course} />
        </Panel>
        <Panel title="Details">
          <CourseForm
            key={course.status}
            tracks={tracks}
            course={course}
            locked={locked}
            priceLocked={course.status === 'PUBLISHED'}
          />
        </Panel>
      </div>
    </>
  );
}
