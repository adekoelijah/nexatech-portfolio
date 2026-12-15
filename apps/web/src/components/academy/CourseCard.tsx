import Link from 'next/link';

import { CoursePreview } from './CoursePreview';
import { TRACKS, formatNaira, lengthLabel, startsLabel, type AcademyCourse } from '@/lib/academy';
import { cn } from '@/lib/utils';

const trackName = (course: AcademyCourse) =>
  TRACKS.find((track) => track.slug === course.tracks[0])?.name ?? '';

export function CourseCard({ course }: { course: AcademyCourse }) {
  const free = course.priceNgn === 0;
  return (
    <article className="group relative flex w-full flex-col overflow-hidden rounded-card border border-line bg-surface transition-[transform,border-color] duration-200 hover:-translate-y-1 hover:border-academyLine motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      <div className="relative">
        <CoursePreview
          preview={course.preview}
          color={course.color}
          className="transition-transform duration-500 group-hover:scale-[1.02] motion-reduce:transition-none"
        />
        <span className="absolute top-3 left-3 rounded-pill bg-bg/85 px-2.5 py-1 text-xs font-semibold text-text backdrop-blur">
          {course.format}
        </span>
        {free && (
          <span className="absolute top-3 right-3 rounded-pill bg-lime px-2.5 py-1 text-xs font-bold text-bg">
            Free
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <p className="text-xs text-textMuted">
          {trackName(course)} · {course.level} · {lengthLabel(course)}
        </p>
        <h3 className="text-lg leading-snug font-bold">
          {/* The pseudo-element stretches the link over the whole card. */}
          <Link
            href={`/courses/${course.slug}`}
            className="rounded-input after:absolute after:inset-0 focus-visible:outline-2 focus-visible:outline-violet"
          >
            {course.title}
          </Link>
        </h3>
        <p className="text-xs text-textMuted">
          <span className="line-clamp-1">
            You&apos;ll build: <span className="text-textSoft">{course.project}</span>
          </span>
        </p>
        <p className="text-sm text-textMuted">with {course.instructor}</p>
        <p className="mt-auto flex items-center justify-between gap-3 border-t border-line pt-4">
          <span className={cn('font-display text-lg font-bold', free && 'text-lime')}>
            {formatNaira(course.priceNgn)}
          </span>
          <span className="text-xs font-medium text-lime">{startsLabel(course)}</span>
        </p>
      </div>
    </article>
  );
}
