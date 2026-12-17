import { Award } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';

import { AssignmentList } from '@/components/learn/AssignmentList';
import { CourseChoice } from '@/components/learn/CourseChoice';
import { EnrolledCourse } from '@/components/learn/EnrolledCourse';
import { LiveBanner } from '@/components/learn/LiveBanner';
import { NotificationBell } from '@/components/learn/NotificationBell';
import { Button } from '@/components/ui/Button';
import { getDashboard, getLearnerCourses } from '@/lib/dashboard';
import { clockTime, dayParts, greeting } from '@/lib/dates';
import { requireSession } from '@/lib/session';
import { cn } from '@/lib/utils';

export const metadata: Metadata = { title: 'Dashboard' };

const BADGE = {
  LIVE: { label: 'Live', style: 'bg-violet/20 text-violetBody' },
  DUE: { label: 'Due', style: 'bg-warning/15 text-warning' },
  QUIZ: { label: 'Quiz', style: 'bg-lime/15 text-lime' },
};

function SectionTitle({
  id,
  href,
  link,
  children,
}: {
  id: string;
  href: string;
  link: string;
  children: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <h2 id={id} className="text-xl font-bold">
        {children}
      </h2>
      <Link href={href} className="text-sm font-semibold text-violetBody hover:text-text">
        {link}
      </Link>
    </div>
  );
}

export default async function DashboardPage() {
  const user = await requireSession('/dashboard');
  const [data, catalogue] = await Promise.all([getDashboard(), getLearnerCourses()]);
  // Free courses first: they can be started straight from here.
  const suggestions = catalogue
    .filter((course) => !course.enrolled)
    .sort((a, b) => a.price - b.price)
    .slice(0, 3);
  const stats = [
    { label: 'Courses', value: data.courses.length, href: '/my-courses' },
    {
      label: 'Lessons done',
      value: data.courses.reduce((sum, course) => sum + course.completedLessons, 0),
      href: '/my-courses',
    },
    { label: 'Upcoming classes', value: data.sessions.length, href: '/live' },
    { label: 'Certificates', value: data.certificates.length, href: '/certificates' },
  ];
  const [current] = data.courses;
  const [latest] = data.certificates;

  return (
    <>
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold sm:text-[2.125rem]">
            {greeting()}, {user.name.split(' ')[0]}
          </h1>
          <p className="mt-2 text-textMuted">
            {current
              ? `You're ${current.percent}% through ${current.title}.`
              : 'Pick a course and your progress will show up here.'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button asChild variant="secondary">
            <Link href="/my-courses">Choose a course</Link>
          </Button>
          <NotificationBell items={data.notifications} />
        </div>
      </header>

      <ul className="mt-7 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((stat) => (
          <li key={stat.label}>
            <Link
              href={stat.href}
              className="block h-full rounded-card border border-line bg-surface px-5 py-4 hover:border-academyLine"
            >
              <span className="block font-display text-3xl font-bold">{stat.value}</span>
              <span className="text-sm text-textMuted">{stat.label}</span>
            </Link>
          </li>
        ))}
      </ul>

      {data.nextSession && (
        <div className="mt-4">
          <LiveBanner session={data.nextSession} />
        </div>
      )}

      {data.courses.length > 0 && (
        <section aria-labelledby="courses-title" className="mt-8">
          <SectionTitle id="courses-title" href="/my-courses" link="All courses">
            Continue learning
          </SectionTitle>
          <ul className="mt-4 grid gap-4 md:grid-cols-2">
            {data.courses.slice(0, 4).map((course) => (
              <EnrolledCourse key={course.slug} course={course} />
            ))}
          </ul>
        </section>
      )}

      <div className="mt-7 grid items-start gap-4 xl:grid-cols-[minmax(0,7fr)_minmax(0,6fr)]">
        <section
          aria-labelledby="week-title"
          className="rounded-card border border-line bg-surface p-5 sm:p-6"
        >
          <h2 id="week-title" className="text-lg font-bold">
            This week
          </h2>
          {data.week.length > 0 ? (
            <ul className="mt-4 divide-y divide-line">
              {data.week.map((item) => {
                const date = dayParts(item.at);
                const badge = BADGE[item.kind];
                return (
                  <li key={`${item.kind}-${item.id}`} className="flex items-center gap-3.5 py-3">
                    <span className="flex w-13 shrink-0 flex-col items-center rounded-input bg-bg py-1.5 leading-tight">
                      <span className="text-[0.6875rem] font-semibold text-textMuted uppercase">
                        {date.weekday}
                      </span>
                      <span className="font-display text-lg font-bold">{date.day}</span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">{item.title}</span>
                      <span className="block text-[0.8125rem] text-textMuted">
                        {item.courseTitle} · {item.kind === 'LIVE' ? '' : 'due '}
                        {clockTime(item.at)}
                      </span>
                    </span>
                    <span
                      className={cn(
                        'shrink-0 rounded-pill px-2.5 py-1 text-xs font-semibold',
                        badge.style,
                      )}
                    >
                      {badge.label}
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-textMuted">Nothing else in the next 7 days.</p>
          )}
        </section>

        <div className="space-y-4">
          <section
            aria-labelledby="assignments-title"
            className="rounded-card border border-line bg-surface p-5 sm:p-6"
          >
            <SectionTitle id="assignments-title" href="/assignments" link="View all">
              Assignments
            </SectionTitle>
            <div className="mt-4">
              <AssignmentList items={data.assignments.slice(0, 3)} />
            </div>
          </section>

          {latest && (
            <Link
              href={`/certificates/${latest.serial}`}
              className="flex items-center gap-4 rounded-card border border-violetLine bg-violetBg p-5 hover:border-violet"
            >
              <span className="flex size-12 shrink-0 items-center justify-center rounded-input bg-violet text-bg">
                <Award aria-hidden className="size-6" />
              </span>
              <span>
                <span className="block font-semibold">
                  {data.certificates.length}{' '}
                  {data.certificates.length === 1 ? 'certificate' : 'certificates'} earned
                </span>
                <span className="block text-sm text-violetBody">
                  {latest.courseTitle} · view and share
                </span>
              </span>
            </Link>
          )}
        </div>
      </div>

      {suggestions.length > 0 && (
        <section aria-labelledby="choose-title" className="mt-8">
          <SectionTitle id="choose-title" href="/my-courses" link="See all courses">
            {data.courses.length > 0 ? 'Choose your next course' : 'Choose your first course'}
          </SectionTitle>
          <ul className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {suggestions.map((course) => (
              <CourseChoice key={course.slug} course={course} />
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
