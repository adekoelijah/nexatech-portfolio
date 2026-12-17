import { PAYMENT_STATUSES } from '@nexatech/shared';
import type { Metadata } from 'next';

import { ManualPaymentForm } from '@/components/admin/ManualPaymentForm';
import { Pager } from '@/components/admin/Pager';
import { PaymentsTable } from '@/components/admin/PaymentsTable';
import { Panel } from '@/components/instructor/Panel';
import { PageHeader } from '@/components/learn/PageHeader';
import { Button } from '@/components/ui/Button';
import { getAdminPayments, getSellableCourses } from '@/lib/admin';

export const metadata: Metadata = { title: 'Payments' };

const CONTROL =
  'min-h-11 rounded-input border border-lineStrong bg-surface px-3 text-base text-text';
const one = (value: string | string[] | undefined) => (typeof value === 'string' ? value : '');

export default async function PaymentsPage({ searchParams }: PageProps<'/admin/payments'>) {
  const search = await searchParams;
  const q = one(search.q).slice(0, 60);
  const status = PAYMENT_STATUSES.find((s) => s === search.status);
  const page = Math.max(1, Math.trunc(Number(search.page)) || 1);
  const [data, courses] = await Promise.all([
    getAdminPayments({ q, status, page }),
    getSellableCourses(),
  ]);

  return (
    <>
      <PageHeader title="Payments" intro="Find a payment, record a bank transfer or refund.">
        <ManualPaymentForm courses={courses} />
      </PageHeader>
      <form className="mt-6 flex flex-wrap gap-2.5">
        <input
          name="q"
          type="search"
          defaultValue={q}
          aria-label="Search by reference, name or email"
          placeholder="Reference, name or email"
          className={`${CONTROL} min-w-0 flex-1 basis-56`}
        />
        <select name="status" aria-label="Status" defaultValue={status ?? ''} className={CONTROL}>
          <option value="">All statuses</option>
          <option value="PAID">Paid</option>
          <option value="PENDING">Pending</option>
          <option value="REFUNDED">Refunded</option>
          <option value="FAILED">Failed</option>
        </select>
        <Button type="submit" variant="secondary">
          Search
        </Button>
      </form>
      <Panel title={`${data.total} ${data.total === 1 ? 'payment' : 'payments'}`} className="mt-5">
        <PaymentsTable payments={data.payments} refundable />
        <Pager
          page={page}
          total={data.total}
          pageSize={data.pageSize}
          base="/admin/payments"
          params={{ q, status }}
        />
      </Panel>
    </>
  );
}
