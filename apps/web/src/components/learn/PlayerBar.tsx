import type { LessonView } from '@nexatech/shared';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export function PlayerBar({ view }: { view: LessonView }) {
  const { course, lesson, progress, access } = view;
  return (
    <header className="flex items-center gap-3 border-b border-line bg-bg px-4 py-3 sm:gap-4 sm:px-6">
      <Link
        href="/dashboard"
        aria-label="Back to dashboard"
        className="flex size-11 shrink-0 items-center justify-center rounded-full border border-line text-text hover:border-lineStrong"
      >
        <ArrowLeft aria-hidden className="size-5" />
      </Link>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[0.8125rem] text-textMuted">
          {course.title} · Module {lesson.moduleNumber}
        </p>
        <h1 className="truncate font-display text-base font-semibold sm:text-lg">{lesson.title}</h1>
      </div>
      {access === 'ENROLLED' && (
        <div className="flex shrink-0 items-center gap-3">
          <span className="hidden text-[0.8125rem] text-textSoft sm:inline">
            {progress.percent}% complete
          </span>
          <span
            role="progressbar"
            aria-label="Course progress"
            aria-valuenow={progress.percent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuetext={`${progress.percent}% complete`}
            className="block h-1.5 w-20 overflow-hidden rounded-pill bg-surface3 sm:w-40"
          >
            <span className="block h-full bg-lime" style={{ width: `${progress.percent}%` }} />
          </span>
        </div>
      )}
    </header>
  );
}
