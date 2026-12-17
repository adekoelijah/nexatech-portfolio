import { Star } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';

import { CourseTable } from '@/components/instructor/CourseTable';
import { EarningsChart } from '@/components/instructor/EarningsChart';
import { Panel } from '@/components/instructor/Panel';
import { PageHeader } from '@/components/learn/PageHeader';
import { Avatar } from '@/components/live/Avatar';
import { Button } from '@/components/ui/Button';
import { clockTime, dayName, fullDate } from '@/lib/dates';
import { naira } from '@/lib/forms';
import { getOverview } from '@/lib/studio';

export const metadata: Metadata = { title: 'Instructor overview' };

function Stat({ label, value, note }: { label: string; value: ReactNode; note: string }) {
  return (
    <li className="rounded-card border border-line bg-surface p-5">
      <p className="text-[0.8125rem] text-textMuted">{label}</p>
      <p className="mt-2 font-display text-3xl font-bold">{value}</p>
      <p className="mt-1 text-[0.8125rem] text-textMuted">{note}</p>
    </li>
  );
}

export default async function InstructorOverviewPage() {
  const data = await getOverview();
  const { earnings, rating, nextSession: next } = data;

  return (
    <>
      <PageHeader title="Overview" intro="Your courses, learners and earnings at a glance.">
        <div className="flex flex-wrap gap-2.5">
          <Button asChild variant="secondary" className="min-h-12">
            <Link href="/instructor/sessions">Schedule a session</Link>
          </Button>
          <Button asChild className="min-h-12">
            <Link href="/instructor/courses/new">+ New course</Link>
          </Button>
        </div>
      </PageHeader>

      <ul className="mt-6 grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Earnings this month"
          value={naira(earnings.thisMonth)}
          note={
            earnings.commissionPercent === null
              ? 'after platform commission'
              : `after ${earnings.commissionPercent}% commission`
          }
        />
        <Stat
          label="Active learners"
          value={data.activeLearners}
          note={`across ${data.liveCourses} live ${data.liveCourses === 1 ? 'course' : 'courses'}`}
        />
        <Stat
          label="Average rating"
          value={
            rating.average === null ? (
              '—'
            ) : (
              <span className="flex items-center gap-2">
                {rating.average.toFixed(1)}
                <Star aria-label="out of 5" className="size-5 fill-lime text-lime" />
              </span>
            )
          }
          note={
            rating.count === 0
              ? 'no reviews yet'
              : `from ${rating.count} ${rating.count === 1 ? 'review' : 'reviews'}`
          }
        />
        <li className="rounded-card border border-violetLine bg-violetBg p-5">
          <p className="text-[0.8125rem] text-violetBody">Next live session</p>
          {next ? (
            <>
              <p className="mt-2 font-semibold">
                {next.title} · {dayName(next.startsAt).slice(0, 3)} {clockTime(next.startsAt)}
              </p>
              <Button asChild variant="academy" className="mt-3">
                <Link href={`/live/${next.id}`}>Start class</Link>
              </Button>
            </>
          ) : (
            <>
              <p className="mt-2 font-semibold">Nothing scheduled</p>
              <Button asChild variant="academy" className="mt-3">
                <Link href="/instructor/sessions">Schedule one</Link>
              </Button>
            </>
          )}
        </li>
      </ul>

      <div className="mt-6 grid items-stretch gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Panel title="Earnings by month">
          <EarningsChart data={earnings.monthly} />
        </Panel>
        <Panel
          title="Grading queue"
          aside={
            data.waiting > 0 && (
              <Link
                href="/instructor/grading"
                className="rounded-pill bg-warning/15 px-2.5 py-1 text-xs font-semibold text-warning"
              >
                {data.waiting} waiting
              </Link>
            )
          }
        >
          {data.queue.length === 0 ? (
            <p className="text-sm text-textMuted">Nothing to grade. You are up to date.</p>
          ) : (
            <ul className="space-y-3">
              {data.queue.map((item) => (
                <li key={item.id} className="flex items-center gap-3 rounded-input bg-bg p-3">
                  <Avatar name={item.learnerName} className="size-9 text-xs" />
                  <p className="min-w-0 flex-1 leading-snug">
                    <span className="block truncate font-semibold">{item.learnerName}</span>
                    <span className="block truncate text-[0.8125rem] text-textMuted">
                      {item.lessonTitle}
                    </span>
                  </p>
                  <Button asChild className="min-h-11 px-4">
                    <Link href="/instructor/grading">
                      Review<span className="sr-only"> {item.learnerName}</span>
                    </Link>
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Panel title="My courses" className="mt-6">
        <CourseTable courses={data.courses} />
      </Panel>

      <Panel
        title="Recent sales"
        className="mt-6"
        aside={
          <p className="text-sm text-textMuted">
            Your share of each paid enrollment
            {earnings.bankLast4 && ` · Payout account ••••${earnings.bankLast4}`}
          </p>
        }
      >
        {earnings.sales.length === 0 ? (
          <p className="border-t border-line pt-4 text-sm text-textMuted">
            No sales yet. Each paid enrollment will be listed here.
          </p>
        ) : (
          <ul className="divide-y divide-line border-t border-line">
            {earnings.sales.slice(0, 5).map((sale) => (
              <li key={sale.id} className="flex flex-wrap justify-between gap-2 py-3">
                <span>
                  {fullDate(sale.paidAt)} · Enrollment, {sale.courseTitle}
                </span>
                <span className="font-semibold">{naira(sale.amount)}</span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
