import { BookOpen } from 'lucide-react';
import type { Metadata } from 'next';

import { CourseChoice } from '@/components/learn/CourseChoice';
import { CoursePicker } from '@/components/learn/CoursePicker';
import { EmptyState } from '@/components/learn/EmptyState';
import { EnrolledCourse } from '@/components/learn/EnrolledCourse';
import { PageHeader } from '@/components/learn/PageHeader';
import { getDashboard, getLearnerCourses } from '@/lib/dashboard';

export const metadata: Metadata = { title: 'My courses' };

export default async function MyCoursesPage() {
  const [{ courses }, catalogue] = await Promise.all([getDashboard(), getLearnerCourses()]);
  const held = catalogue.filter((course) => course.state === 'PENDING');
  const available = catalogue.filter((course) => !course.enrolled && course.state !== 'PENDING');
  const finished = catalogue.filter(
    (course) => course.enrolled && !courses.some((active) => active.slug === course.slug),
  );

  return (
    <>
      <PageHeader
        title="My courses"
        intro="Carry on where you stopped, or choose your next course."
      />

      <section aria-labelledby="enrolled-title" className="mt-8">
        <h2 id="enrolled-title" className="mb-4 text-xl font-bold">
          Enrolled
        </h2>
        {courses.length > 0 ? (
          <ul className="grid gap-4 md:grid-cols-2">
            {courses.map((course) => (
              <EnrolledCourse key={course.slug} course={course} />
            ))}
          </ul>
        ) : (
          <EmptyState icon={BookOpen} title="No courses yet">
            Choose one below to get started.
          </EmptyState>
        )}
      </section>

      {held.length > 0 && (
        <section aria-labelledby="held-title" className="mt-10">
          <h2 id="held-title" className="text-xl font-bold">
            Seat held
          </h2>
          <p className="mt-1 mb-4 text-sm text-textMuted">
            These open fully once your payment is confirmed. You can start on the free lesson now.
          </p>
          <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {held.map((course) => (
              <CourseChoice key={course.slug} course={course} />
            ))}
          </ul>
        </section>
      )}

      {finished.length > 0 && (
        <section aria-labelledby="finished-title" className="mt-10">
          <h2 id="finished-title" className="mb-4 text-xl font-bold">
            Completed
          </h2>
          <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {finished.map((course) => (
              <CourseChoice key={course.slug} course={course} completed />
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="choose-title" className="mt-10">
        <h2 id="choose-title" className="text-xl font-bold">
          Choose a course
        </h2>
        <CoursePicker courses={available} />
      </section>
    </>
  );
}
