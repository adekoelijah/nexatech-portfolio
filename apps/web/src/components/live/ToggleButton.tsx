import type { ComponentProps } from 'react';

import { cn } from '@/lib/utils';

const TONES = {
  plain: 'border-line bg-surface text-text',
  off: 'border-danger bg-danger/15 text-danger',
  lime: 'border-lime bg-lime text-bg',
  violet: 'border-violet bg-violet text-bg',
  leave: 'border-danger bg-danger text-bg',
};

export function ToggleButton({
  tone = 'plain',
  className,
  ...props
}: ComponentProps<'button'> & { tone?: keyof typeof TONES }) {
  return (
    <button
      type="button"
      className={cn(
        'inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-pill border px-5 text-sm font-semibold hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50',
        TONES[tone],
        className,
      )}
      {...props}
    />
  );
}
