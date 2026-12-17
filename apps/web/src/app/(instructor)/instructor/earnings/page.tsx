import type { Metadata } from 'next';

import { EarningsChart } from '@/components/instructor/EarningsChart';
import { Panel } from '@/components/instructor/Panel';
import { PageHeader } from '@/components/learn/PageHeader';
import { fullDate } from '@/lib/dates';
import { naira } from '@/lib/forms';
import { getStudioEarnings } from '@/lib/studio';

export const metadata: Metadata = { title: 'Earnings' };

const PAYOUT = { PENDING: 'Pending', SETTLED: 'Settled', FAILED: 'Failed' };

export default async function EarningsPage() {
  const data = await getStudioEarnings();

  return (
    <>
      <PageHeader
        title="Earnings"
        intro={`${naira(data.total)} earned in total, after commission. ${naira(data.thisMonth)} this month.`}
      />
      <div className="mt-6 space-y-4">
        <Panel title="Earnings by month">
          <EarningsChart data={data.monthly} />
        </Panel>
        <Panel title="Sales">
          {data.sales.length === 0 ? (
            <p className="text-textMuted">No paid enrollments yet.</p>
          ) : (
            <ul className="divide-y divide-line">
              {data.sales.map((sale) => (
                <li key={sale.id} className="flex flex-wrap justify-between gap-2 py-3">
                  <span>
                    {fullDate(sale.paidAt)} · {sale.courseTitle}
                  </span>
                  <span className="font-semibold">{naira(sale.amount)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel
          title="Bank payouts"
          aside={
            data.bankLast4 && <p className="text-sm text-textMuted">Account ••••{data.bankLast4}</p>
          }
        >
          {data.payouts.length === 0 ? (
            <p className="text-textMuted">No bank settlements recorded yet.</p>
          ) : (
            <ul className="divide-y divide-line">
              {data.payouts.map((payout) => (
                <li key={payout.id} className="flex flex-wrap justify-between gap-2 py-3">
                  <span>
                    {payout.settledAt ? fullDate(payout.settledAt) : 'Not settled yet'} ·{' '}
                    {PAYOUT[payout.status]}
                  </span>
                  <span className="font-semibold">{naira(payout.amount)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}
