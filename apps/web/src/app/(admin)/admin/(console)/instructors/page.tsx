import type { Metadata } from 'next';

import { ApplicationsList } from '@/components/admin/ApplicationsList';
import { Panel } from '@/components/instructor/Panel';
import { PageHeader } from '@/components/learn/PageHeader';
import { getApplications } from '@/lib/admin';

export const metadata: Metadata = { title: 'Instructor approvals' };

export default async function ApprovalsPage() {
  const data = await getApplications();
  return (
    <>
      <PageHeader
        title="Instructor approvals"
        intro="Oldest first. Watch the sample before deciding."
      />
      <Panel title={`Waiting (${data.applications.length})`} className="mt-6">
        <p className="-mt-2 mb-3 text-sm text-textMuted">
          Your commission is {data.commissionPercent}%.{' '}
          {data.paystack
            ? 'Approving creates their Paystack subaccount.'
            : 'Paystack is not configured, so approving does not create a payout subaccount yet.'}
        </p>
        <ApplicationsList applications={data.applications} paystack={data.paystack} />
      </Panel>
    </>
  );
}
