import type { LessonView, PlayerLesson } from '@nexatech/shared';
import { Check, Lock, Play } from 'lucide-react';
import Link from 'next/link';

import { dayParts } from '@/lib/dates';
import { cn } from '@/lib/utils';

/** The short note on the right of a row: how long, how many questions, or when it is due. */
function meta(lesson: PlayerLesson): string {
  switch (lesson.type) {
    case 'VIDEO':
      return lesson.durationMin > 0 ? `${lesson.durationMin} min` : 'Video';
    case 'REPLAY':
      return 'Replay';
    case 'LIVE':
      return 'Live';
    case 'QUIZ':
      return lesson.questions ? `${lesson.questions} Qs` : 'Quiz';
    case 'ASSIGNMENT':
      return lesson.dueAt ? `Due ${dayParts(lesson.dueAt).weekday}` : 'Project';
    default:
      return lesson.durationMin > 0 ? `${lesson.durationMin} min` : 'Reading';
  }
}

function Marker({ lesson }: { lesson: PlayerLesson }) {
  if (lesson.state === 'DONE') {
    return (
      <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-lime text-bg">
        <Check aria-hidden className="size-3" strokeWidth={3.5} />
        <span className="sr-only">Completed. </span>
      </span>
    );
  }
  if (lesson.state === 'CURRENT') {
    return (
      <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-violet text-bg">
        <Play aria-hidden className="size-2.5 translate-x-px fill-current" />
        <span className="sr-only">Current lesson. </span>
      </span>
    );
  }
  if (lesson.locked) {
    return (
      <span className="flex size-5 shrink-0 items-center justify-center text-textMuted">
        <Lock aria-hidden className="size-3.5" />
        <span className="sr-only">Locked. </span>
      </span>
    );
  }
  return <span aria-hidden className="size-5 shrink-0 rounded-full border-2 border-lineStrong" />;
}

export function LessonOutline({ view }: { view: LessonView }) {
  return (
    <nav aria-label="Course content" className="px-3 py-6 lg:px-5">
      <h2 className="px-2 font-display text-xl font-semibold">Course content</h2>
      <div className="mt-5 space-y-6">
        {view.modules.map((module) => (
          <section key={module.id} aria-labelledby={`module-${module.id}`}>
            <h3
              id={`module-${module.id}`}
              className="px-2 text-xs font-medium tracking-[0.14em] text-textMuted uppercase"
            >
              Module {module.number} · {module.title}
            </h3>
            <ul className="mt-2 space-y-0.5">
              {module.lessons.map((lesson) => {
                const row = cn(
                  'flex min-h-11 items-center gap-3 rounded-input px-2 py-2 text-[0.9375rem]',
                  lesson.state === 'CURRENT' && 'bg-violet/15 font-semibold text-text',
                  lesson.state !== 'CURRENT' && !lesson.locked && 'text-textSoft hover:bg-surface',
                  lesson.locked && 'text-textMuted',
                );
                const content = (
                  <>
                    <Marker lesson={lesson} />
                    <span className="min-w-0 flex-1 leading-snug">{lesson.title}</span>
                    <span className="shrink-0 text-xs font-semibold text-textMuted">
                      {meta(lesson)}
                    </span>
                  </>
                );
                return (
                  <li key={lesson.id}>
                    {lesson.locked ? (
                      <span className={row}>{content}</span>
                    ) : (
                      <Link
                        href={`/learn/${view.course.slug}/${lesson.id}`}
                        aria-current={lesson.state === 'CURRENT' ? 'page' : undefined}
                        className={row}
                      >
                        {content}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </nav>
  );
}
