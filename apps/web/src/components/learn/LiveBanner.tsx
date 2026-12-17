import type { Dashboard } from '@nexatech/shared';
import { Video } from 'lucide-react';
import Link from 'next/link';

import { startsIn } from '@/lib/dates';

export function LiveBanner({ session }: { session: NonNullable<Dashboard['nextSession']> }) {
  return (
    <section
      aria-label="Next live class"
      className="flex flex-col gap-5 rounded-panel bg-violet p-6 text-bg sm:flex-row sm:items-center sm:px-7 sm:py-8"
    >
      <span className="flex size-14 shrink-0 items-center justify-center rounded-input bg-bg text-violet">
        <Video aria-hidden className="size-6" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold tracking-[0.14em] uppercase">
          Live class · {startsIn(session.startsAt)}
        </p>
        <h2 className="mt-1 text-2xl font-bold">{session.title}</h2>
        <p className="mt-0.5 text-sm">
          {session.courseTitle}
          {session.moduleNumber !== null && ` · Module ${session.moduleNumber}`}
        </p>
      </div>
      <Link
        href={`/live/${session.id}`}
        className="inline-flex min-h-13 items-center justify-center rounded-pill bg-bg px-6 font-semibold text-text hover:opacity-90 focus-visible:ring-4 focus-visible:ring-bg/50"
      >
        Join class
      </Link>
    </section>
  );
}
