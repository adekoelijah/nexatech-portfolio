import type { CourseStatus } from '@nexatech/shared';

import { cn } from '@/lib/utils';

const STATUS: Record<CourseStatus, { label: string; style: string }> = {
  PUBLISHED: { label: 'Live', style: 'bg-lime/15 text-lime' },
  IN_REVIEW: { label: 'In review', style: 'bg-warning/15 text-warning' },
  DRAFT: { label: 'Draft', style: 'bg-surface3 text-textSoft' },
  ARCHIVED: { label: 'Archived', style: 'bg-surface3 text-textMuted' },
};

export function StatusBadge({ status }: { status: CourseStatus }) {
  const { label, style } = STATUS[status];
  return (
    <span className={cn('rounded-pill px-2.5 py-1 text-xs font-semibold whitespace-nowrap', style)}>
      {label}
    </span>
  );
}
