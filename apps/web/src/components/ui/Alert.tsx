import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

export function Alert({
  tone = 'error',
  children,
}: {
  tone?: 'error' | 'success';
  children: ReactNode;
}) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'rounded-input border bg-surface2 px-4 py-3 text-sm',
        tone === 'error' ? 'border-danger text-danger' : 'border-info text-info',
      )}
    >
      {children}
    </div>
  );
}
