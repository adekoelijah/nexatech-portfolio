'use client';

import { ADMIN_PERIODS, type AdminPeriod } from '@nexatech/shared';
import { useRouter } from 'next/navigation';

const LABELS: Record<AdminPeriod, string> = {
  'this-month': 'This month',
  'last-month': 'Last month',
  'last-90-days': 'Last 90 days',
  'all-time': 'All time',
};

export function PeriodSelect({ value }: { value: AdminPeriod }) {
  const router = useRouter();
  return (
    <label className="flex items-center gap-2 text-sm text-textMuted">
      Period
      <select
        value={value}
        onChange={(e) => router.replace(`/admin?period=${e.target.value}`)}
        className="min-h-11 rounded-input border border-lineStrong bg-surface px-3 text-text"
      >
        {ADMIN_PERIODS.map((period) => (
          <option key={period} value={period}>
            {LABELS[period]}
          </option>
        ))}
      </select>
    </label>
  );
}
