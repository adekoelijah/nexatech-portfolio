'use client';

import type { AdminPayment } from '@nexatech/shared';
import { formatMoney } from '@nexatech/shared';
import { useState } from 'react';

import { fullDate } from '@/lib/dates';
import { cn } from '@/lib/utils';

import { ReasonDialog } from './ReasonDialog';
import { useAdminAction } from './StepUp';

const money = (amount: number, currency: string) =>
  formatMoney(Math.round(amount * 100), currency === 'USD' ? 'USD' : 'NGN');

function status(payment: AdminPayment) {
  if (payment.status === 'REFUNDED')
    return { label: 'Refunded', tone: 'bg-surface3 text-textSoft' };
  if (payment.status === 'FAILED') return { label: 'Failed', tone: 'bg-danger/15 text-danger' };
  if (payment.status === 'PENDING') {
    const label = payment.provider === 'MANUAL' ? 'Awaiting transfer' : 'Pending';
    return { label, tone: 'bg-warning/15 text-warning' };
  }
  const label = payment.payoutDue ? 'Paid · payout due' : payment.split ? 'Paid · split' : 'Paid';
  return { label, tone: 'bg-lime/15 text-lime' };
}

export function PaymentsTable({
  payments,
  refundable = false,
}: {
  payments: AdminPayment[];
  refundable?: boolean;
}) {
  const [refunding, setRefunding] = useState<AdminPayment | null>(null);
  const action = useAdminAction(() => setRefunding(null));

  if (payments.length === 0) {
    return <p className="border-t border-line pt-4 text-sm text-textMuted">No payments to show.</p>;
  }
  return (
    <>
      <div className="relative overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-[0.9375rem]">
          <thead className="text-[0.8125rem] text-textMuted">
            <tr className="border-b border-line [&>th]:px-2 [&>th]:py-3 [&>th]:font-medium">
              <th scope="col">Reference</th>
              <th scope="col">Learner</th>
              <th scope="col">Course</th>
              <th scope="col" className="text-right">
                Amount
              </th>
              <th scope="col" className="text-right">
                Your share
              </th>
              <th scope="col">Status</th>
              {refundable && (
                <th scope="col">
                  <span className="sr-only">Actions</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {payments.map((payment) => {
              const { label, tone } = status(payment);
              return (
                <tr key={payment.id} className="[&>td]:px-2 [&>td]:py-3">
                  <td className="font-mono text-[0.8125rem] text-textSoft">
                    {payment.reference}
                    <span className="block font-sans text-xs text-textMuted">
                      {fullDate(payment.createdAt)}
                    </span>
                  </td>
                  <td>{payment.learner}</td>
                  <td>{payment.course}</td>
                  <td className="text-right whitespace-nowrap">
                    {money(payment.amount, payment.currency)}
                  </td>
                  <td className="text-right whitespace-nowrap">
                    {money(payment.platformShare, payment.currency)} ({payment.sharePercent}%)
                  </td>
                  <td>
                    <span
                      className={cn(
                        'rounded-pill px-2.5 py-1 text-xs font-semibold whitespace-nowrap',
                        tone,
                      )}
                    >
                      {label}
                    </span>
                  </td>
                  {refundable && (
                    <td className="text-right">
                      {payment.status === 'PAID' && (
                        <button
                          type="button"
                          onClick={() => {
                            action.reset();
                            setRefunding(payment);
                          }}
                          className="min-h-11 cursor-pointer px-2 text-sm font-semibold text-danger"
                        >
                          Refund<span className="sr-only"> {payment.reference}</span>
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {refunding && (
        <ReasonDialog
          title={`Refund ${money(refunding.amount, refunding.currency)}?`}
          description={`${refunding.learner} loses access to ${refunding.course}. ${
            refunding.provider === 'MANUAL'
              ? 'This was a bank transfer: send the money back yourself.'
              : 'The money is returned through the payment provider.'
          } This cannot be undone.`}
          label="Reason"
          confirm="Refund payment"
          busy={action.isPending}
          error={action.error?.message}
          onClose={() => setRefunding(null)}
          onConfirm={(reason) =>
            action.mutate({ path: `/payments/${refunding.id}/refund`, body: { reason } })
          }
        />
      )}
    </>
  );
}
