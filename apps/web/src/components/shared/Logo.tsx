import Link from 'next/link';

import { cn } from '@/lib/utils';

export function Logo({
  variant,
  label = 'Institute',
}: {
  variant: 'portfolio' | 'academy';
  /** The small word under the name. */
  label?: string;
}) {
  return (
    <Link
      href={variant === 'academy' ? '/academy' : '/'}
      className="inline-flex min-h-11 items-center gap-2.5 rounded-input"
    >
      <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden>
        <rect
          width="34"
          height="34"
          rx="10"
          className={cn(variant === 'academy' ? 'fill-violet' : 'fill-lime')}
        />
        <path
          d="M11 23V11l12 12V11"
          fill="none"
          className="stroke-bg"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="flex flex-col leading-none">
        <span className="font-display text-lg font-bold">NexaTech</span>
        <span className="mt-0.5 text-[0.625rem] font-semibold tracking-[0.2em] text-textMuted uppercase">
          {label}
        </span>
      </span>
    </Link>
  );
}
