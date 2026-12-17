import type { Dashboard } from '@nexatech/shared';
import Link from 'next/link';

import { CourseTile } from './CourseTile';

export function EnrolledCourse({ course }: { course: Dashboard['courses'][number] }) {
  return (
    <li>
      <Link
        href={`/learn/${course.slug}`}
        className="flex h-full items-center gap-4 rounded-card border border-line bg-surface p-5 transition-[transform,border-color] hover:-translate-y-1 hover:border-academyLine motion-reduce:hover:translate-y-0"
      >
        <CourseTile title={course.title} />
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">{course.title}</span>
          <span className="mt-1 block truncate text-sm text-textMuted">
            {course.nextLesson ? `Next: ${course.nextLesson}` : 'All lessons complete'}
          </span>
          <span
            role="progressbar"
            aria-label={`${course.title} progress`}
            aria-valuenow={course.percent}
            aria-valuemin={0}
            aria-valuemax={100}
            className="mt-3 block h-1.5 overflow-hidden rounded-pill bg-surface3"
          >
            <span className="block h-full bg-lime" style={{ width: `${course.percent}%` }} />
          </span>
          <span className="mt-1.5 flex justify-between gap-2 text-[0.8125rem] text-textMuted">
            <span>{course.percent}% complete</span>
            <span>
              {course.completedLessons} of {course.totalLessons} lessons
            </span>
          </span>
        </span>
      </Link>
    </li>
  );
}
