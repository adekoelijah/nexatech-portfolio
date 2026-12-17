import type { Metadata } from 'next';
import Link from 'next/link';

import { CancelClassButton } from '@/components/instructor/CancelClassButton';
import { Panel } from '@/components/instructor/Panel';
import { ScheduleForm } from '@/components/instructor/ScheduleForm';
import { PageHeader } from '@/components/learn/PageHeader';
import { Button } from '@/components/ui/Button';
import { clockTime, isJoinable, longDate } from '@/lib/dates';
import { getStudioCourses, getStudioSessions } from '@/lib/studio';

export const metadata: Metadata = { title: 'Live sessions' };

export default async function SessionsPage() {
  const [{ upcoming, past }, courses] = await Promise.all([
    getStudioSessions(),
    getStudioCourses(),
  ]);

  return (
    <>
      <PageHeader
        title="Live sessions"
        intro="Schedule classes and start them here. Times are in West Africa Time."
      />
      <div className="mt-6 grid items-start gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="space-y-4">
          <Panel title="Upcoming">
            {upcoming.length === 0 ? (
              <p className="text-textMuted">No classes scheduled.</p>
            ) : (
              <ul className="divide-y divide-line">
                {upcoming.map((session) => (
                  <li key={session.id} className="flex flex-wrap items-center gap-3 py-3">
                    <div className="min-w-0 flex-1 basis-56">
                      <p className="font-semibold">{session.title}</p>
                      <p className="text-sm text-textMuted">
                        {session.courseTitle} · {longDate(session.startsAt)},{' '}
                        {clockTime(session.startsAt)} · {session.durationMin} min
                      </p>
                    </div>
                    {session.status === 'SCHEDULED' && (
                      <CancelClassButton id={session.id} title={session.title} />
                    )}
                    <Button
                      asChild
                      variant={isJoinable(session.startsAt) ? 'academy' : 'secondary'}
                    >
                      <Link href={`/live/${session.id}`}>
                        {isJoinable(session.startsAt) ? 'Start class' : 'Open lobby'}
                        <span className="sr-only">: {session.title}</span>
                      </Link>
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          {past.length > 0 && (
            <Panel title="Past classes">
              <ul className="divide-y divide-line">
                {past.map((session) => (
                  <li key={session.id} className="flex flex-wrap justify-between gap-2 py-3">
                    <span>
                      <span className="block font-medium">{session.title}</span>
                      <span className="block text-sm text-textMuted">
                        {longDate(session.startsAt)} · {session.courseTitle}
                      </span>
                    </span>
                    <span className="text-sm text-textMuted">
                      {session.status === 'CANCELLED'
                        ? 'Cancelled'
                        : `${session.attended} attended`}
                    </span>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>
        <Panel title="Schedule a session">
          {courses.length > 0 ? (
            <ScheduleForm courses={courses} />
          ) : (
            <p className="text-textMuted">Create a course before scheduling a class.</p>
          )}
        </Panel>
      </div>
    </>
  );
}
