import type { Metadata } from 'next';

import { Pager } from '@/components/admin/Pager';
import { SecurityPanel } from '@/components/admin/SecurityPanel';
import { Panel } from '@/components/instructor/Panel';
import { PageHeader } from '@/components/learn/PageHeader';
import { LogoutButton } from '@/components/shared/LogoutButton';
import { getAdminSessions, getAuditLog } from '@/lib/admin';
import { clockTime, fullDate } from '@/lib/dates';

export const metadata: Metadata = { title: 'Admin settings' };

export default async function AdminSettingsPage({ searchParams }: PageProps<'/admin/settings'>) {
  const page = Math.max(1, Math.trunc(Number((await searchParams).page)) || 1);
  const [sessions, audit] = await Promise.all([getAdminSessions(), getAuditLog(page)]);

  return (
    <>
      <PageHeader title="Settings" intro="Your admin security and the record of what was done.">
        <LogoutButton />
      </PageHeader>
      <Panel title="Security" className="mt-6">
        <SecurityPanel sessions={sessions} />
      </Panel>
      <Panel
        title="Audit log"
        className="mt-6"
        aside={
          <span
            className={
              audit.intact
                ? 'rounded-pill bg-lime/15 px-2.5 py-1 text-xs font-semibold text-lime'
                : 'rounded-pill bg-danger/15 px-2.5 py-1 text-xs font-semibold text-danger'
            }
          >
            {audit.intact ? 'Integrity checked' : 'Integrity check failed: investigate now'}
          </span>
        }
      >
        <ol className="divide-y divide-line border-t border-line">
          {audit.entries.map((entry) => (
            <li key={entry.seq} className="py-3 text-sm [overflow-wrap:anywhere]">
              <p>{entry.detail || entry.action}</p>
              <p className="mt-0.5 text-[0.8125rem] text-textMuted">
                #{entry.seq} · {entry.actor} · {entry.action} · {fullDate(entry.at)},{' '}
                {clockTime(entry.at)} · {entry.ip}
              </p>
            </li>
          ))}
        </ol>
        <Pager page={page} total={audit.total} pageSize={audit.pageSize} base="/admin/settings" />
      </Panel>
    </>
  );
}
