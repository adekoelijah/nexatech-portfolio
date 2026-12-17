import { ADMIN_PERIODS, type AdminPeriod } from '@nexatech/shared';
import type { Metadata } from 'next';
import Link from 'next/link';

import { ApplicationsList } from '@/components/admin/ApplicationsList';
import { ManualPaymentForm } from '@/components/admin/ManualPaymentForm';
import { PaymentsTable } from '@/components/admin/PaymentsTable';
import { PeriodSelect } from '@/components/admin/PeriodSelect';
import { Panel } from '@/components/instructor/Panel';
import { PageHeader } from '@/components/learn/PageHeader';
import { getAdminOverview, getSellableCourses } from '@/lib/admin';
import { naira } from '@/lib/forms';
import { cn } from '@/lib/utils';

export const metadata: Metadata = { title: 'Admin overview' };

function Stat({
  label,
  value,
  note,
  tone,
  href,
}: {
  label: string;
  value: string | number;
  note: string;
  tone?: 'lime' | 'violet';
  href?: string;
}) {
  const body = (
    <>
      <p className={cn('text-[0.8125rem]', tone ? '' : 'text-textMuted')}>{label}</p>
      <p className="mt-2 font-display text-3xl font-bold text-text [overflow-wrap:anywhere]">
        {value}
      </p>
      <p className={cn('mt-1 text-[0.8125rem]', tone ? '' : 'text-textMuted')}>{note}</p>
    </>
  );
  return (
    <li
      className={cn(
        'rounded-card border',
        tone === 'lime' && 'border-lime/30 bg-lime/10 text-lime',
        tone === 'violet' && 'border-violetLine bg-violetBg text-violetBody',
        !tone && 'border-line bg-surface',
      )}
    >
      {href ? (
        <Link href={href} className="block h-full p-5">
          {body}
        </Link>
      ) : (
        <div className="p-5">{body}</div>
      )}
    </li>
  );
}

export default async function AdminOverviewPage({ searchParams }: PageProps<'/admin'>) {
  const { period: requested } = await searchParams;
  const period: AdminPeriod = ADMIN_PERIODS.find((p) => p === requested) ?? 'this-month';
  const [data, courses] = await Promise.all([getAdminOverview(period), getSellableCourses()]);

  return (
    <>
      <PageHeader title="Admin overview" intro="Everything happening on NexaTech Institute.">
        <PeriodSelect value={period} />
      </PageHeader>

      <ul className="mt-6 grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Gross sales" value={naira(data.grossSales)} note="all enrollments" />
        <Stat
          tone="lime"
          label="Your commission"
          value={naira(data.commission)}
          note={`${data.commissionPercent}% of instructor sales + your own courses`}
        />
        <Stat label="New learners" value={data.newLearners} note="signed up this period" />
        <Stat
          tone="violet"
          label="Pending approvals"
          value={data.pendingApprovals}
          note={data.pendingApprovals === 1 ? 'instructor application' : 'instructor applications'}
          href="/admin/instructors"
        />
      </ul>

      {data.coursesInReview > 0 && (
        <p className="mt-4 rounded-input border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-warning">
          {data.coursesInReview === 1
            ? '1 course is waiting for review.'
            : `${data.coursesInReview} courses are waiting for review.`}{' '}
          <Link href="/admin/courses" className="font-semibold underline">
            Review
          </Link>
        </p>
      )}

      <Panel title="Instructor applications" className="mt-6">
        <p className="-mt-2 mb-3 text-sm text-textMuted">
          {data.paystack
            ? 'Approving creates their Paystack subaccount with your commission.'
            : 'Paystack is not configured, so approving does not create a payout subaccount yet.'}
        </p>
        <ApplicationsList applications={data.applications} paystack={data.paystack} />
      </Panel>

      <Panel
        title="Recent payments"
        className="mt-6"
        aside={<ManualPaymentForm courses={courses} />}
      >
        <PaymentsTable payments={data.payments} />
      </Panel>
    </>
  );
}
