import { Video } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';

import { EmptyState } from '@/components/learn/EmptyState';
import { PageHeader } from '@/components/learn/PageHeader';
import { Button } from '@/components/ui/Button';
import { getDashboard, getTeaching } from '@/lib/dashboard';
import { clockTime, isJoinable, longDate, startsIn } from '@/lib/dates';

export const metadata: Metadata = { title: 'Live classes' };

export default async function LiveClassesPage() {
  const [{ sessions }, teaching] = await Promise.all([getDashboard(), getTeaching()]);
  // The API sends each class once, soonest first; group them under their day.
  const days = new Map<string, typeof sessions>();
  for (const session of sessions) {
    const day = longDate(session.startsAt);
    days.set(day, [...(days.get(day) ?? []), session]);
  }

  return (
    <>
      <PageHeader
        title="Live classes"
        intro="Your classes for the next 30 days. Times are in West Africa Time."
      />
      <div className="mt-8 space-y-8">
        {teaching.length > 0 && (
          <section aria-labelledby="teaching-title">
            <h2 id="teaching-title" className="mb-3 text-xl font-bold">
              Classes you teach
            </h2>
            <ul className="space-y-3">
              {teaching.map((session) => (
                <li
                  key={session.id}
                  className="flex flex-wrap items-center gap-4 rounded-card border border-violetLine bg-violetBg p-5"
                >
                  <div className="min-w-0 flex-1 basis-52">
                    <h3 className="font-semibold">{session.title}</h3>
                    <p className="text-sm text-violetBody">
                      {session.courseTitle} · {longDate(session.startsAt)},{' '}
                      {clockTime(session.startsAt)}
                    </p>
                  </div>
                  <Button asChild variant="academy">
                    <Link href={`/live/${session.id}`}>
                      Open classroom<span className="sr-only">: {session.title}</span>
                    </Link>
                  </Button>
                </li>
              ))}
            </ul>
          </section>
        )}
        {sessions.length === 0 && teaching.length === 0 && (
          <EmptyState icon={Video} title="No classes scheduled">
            Classes for your courses appear here once an instructor schedules them.
          </EmptyState>
        )}
        {[...days].map(([day, list]) => (
          <section key={day} aria-label={day}>
            <h2 className="mb-3 text-sm font-semibold tracking-[0.1em] text-textMuted uppercase">
              {day}
            </h2>
            <ul className="space-y-3">
              {list.map((session) => (
                <li
                  key={session.id}
                  className="flex flex-wrap items-center gap-4 rounded-card border border-line bg-surface p-5"
                >
                  <p className="w-28 shrink-0 font-display font-bold">
                    {clockTime(session.startsAt)}
                  </p>
                  <div className="min-w-0 flex-1 basis-52">
                    <h3 className="font-semibold">{session.title}</h3>
                    <p className="text-sm text-textMuted">
                      {session.courseTitle} · {session.durationMin} min
                    </p>
                  </div>
                  {isJoinable(session.startsAt) ? (
                    <Button asChild variant="academy">
                      <Link href={`/live/${session.id}`}>
                        Join class<span className="sr-only">: {session.title}</span>
                      </Link>
                    </Button>
                  ) : (
                    <p className="rounded-pill bg-surface3 px-3 py-1.5 text-sm text-textSoft">
                      {startsIn(session.startsAt).startsWith('starts')
                        ? startsIn(session.startsAt)
                        : 'Scheduled'}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
