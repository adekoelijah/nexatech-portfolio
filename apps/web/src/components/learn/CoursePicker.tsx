'use client';

import type { LearnerCourse } from '@nexatech/shared';
import { Search } from 'lucide-react';
import { useState } from 'react';

import { cn } from '@/lib/utils';

import { CourseChoice } from './CourseChoice';

export function CoursePicker({ courses }: { courses: LearnerCourse[] }) {
  const [query, setQuery] = useState('');
  const [track, setTrack] = useState('All');
  const tracks = ['All', ...new Set(courses.map((course) => course.track))];
  const needle = query.trim().toLowerCase();
  const shown = courses.filter(
    (course) =>
      (track === 'All' || course.track === track) &&
      `${course.title} ${course.summary}`.toLowerCase().includes(needle),
  );

  return (
    <>
      <div className="relative mt-4 max-w-md">
        <Search
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-textMuted"
        />
        <input
          type="search"
          aria-label="Search courses"
          placeholder="Search courses"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="min-h-11 w-full rounded-pill border border-lineStrong bg-surface pr-4 pl-11 outline-none placeholder:text-textMuted focus:border-violet focus:ring-4 focus:ring-violet/25"
        />
      </div>
      <div role="group" aria-label="Filter by track" className="mt-3 flex flex-wrap gap-2">
        {tracks.map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={track === name}
            onClick={() => setTrack(name)}
            className={cn(
              'min-h-11 cursor-pointer rounded-pill border px-4 text-sm font-medium',
              track === name
                ? 'border-violet bg-violet text-bg'
                : 'border-line text-textMuted hover:text-text',
            )}
          >
            {name}
          </button>
        ))}
      </div>
      <p role="status" className="mt-4 text-sm text-textMuted">
        {shown.length} {shown.length === 1 ? 'course' : 'courses'}
      </p>
      <ul className="mt-3 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {shown.map((course) => (
          <CourseChoice key={course.slug} course={course} />
        ))}
      </ul>
    </>
  );
}
