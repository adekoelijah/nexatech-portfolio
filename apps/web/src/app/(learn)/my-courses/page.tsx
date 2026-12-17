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
  const available = catalogue.filter((course) => !course.enrolled);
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
