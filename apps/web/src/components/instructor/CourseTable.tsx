import type { StudioCourseRow } from '@nexatech/shared';
import Link from 'next/link';

import { naira } from '@/lib/forms';

import { StatusBadge } from './StatusBadge';

export function CourseTable({ courses }: { courses: StudioCourseRow[] }) {
  if (courses.length === 0) {
    return (
      <p className="text-textMuted">
        You have no courses yet.{' '}
        <Link href="/instructor/courses/new" className="font-semibold text-violetBody underline">
          Create your first course
        </Link>
      </p>
    );
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left md:min-w-[640px]">
        <thead className="text-[0.8125rem] text-textMuted">
          <tr className="border-b border-line">
            <th scope="col" className="px-2 py-3 font-medium">
              Course
            </th>
            <th scope="col" className="hidden px-2 py-3 font-medium md:table-cell">
              Status
            </th>
            <th scope="col" className="hidden px-2 py-3 font-medium md:table-cell">
              Learners
            </th>
            <th scope="col" className="hidden px-2 py-3 font-medium md:table-cell">
              Completion
            </th>
            <th scope="col" className="hidden px-2 py-3 text-right font-medium md:table-cell">
              Your earnings
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {courses.map((course) => {
            const completion = course.completion === null ? '—' : `${course.completion}%`;
            return (
              <tr key={course.id} className="text-[0.9375rem] hover:bg-surface2">
                <th scope="row" className="px-2 font-semibold">
                  <Link
                    href={`/instructor/courses/${course.id}`}
                    className="flex min-h-13 items-center hover:text-violetBody"
                  >
                    {course.title}
                  </Link>
                  {/* The other columns, folded under the title on small screens. */}
                  <p className="flex flex-wrap items-center gap-x-3 gap-y-1 pb-3 text-[0.8125rem] font-normal text-textMuted md:hidden">
                    <StatusBadge status={course.status} />
                    <span>
                      {course.learners} {course.learners === 1 ? 'learner' : 'learners'}
                    </span>
                    <span>{completion} completion</span>
                    <span>{naira(course.earnings)} earned</span>
                  </p>
                </th>
                <td className="hidden px-2 md:table-cell">
                  <StatusBadge status={course.status} />
                </td>
                <td className="hidden px-2 md:table-cell">{course.learners}</td>
                <td className="hidden px-2 md:table-cell">{completion}</td>
                <td className="hidden px-2 text-right md:table-cell">{naira(course.earnings)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
