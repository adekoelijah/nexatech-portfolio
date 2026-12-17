'use client';

import { useState } from 'react';

import { naira } from '@/lib/forms';
import { cn } from '@/lib/utils';

const monthName = (month: string, style: 'short' | 'long' = 'short') =>
  new Intl.DateTimeFormat('en-US', {
    month: style,
    ...(style === 'long' && { year: 'numeric' }),
    timeZone: 'UTC',
  }).format(new Date(`${month}-01T00:00:00Z`));

/** One series, so no legend: the current month is picked out and every value is on hover. */
export function EarningsChart({ data }: { data: { month: string; amount: number }[] }) {
  const [active, setActive] = useState<number>();
  const max = Math.max(...data.map((d) => d.amount));
  const last = data.length - 1;

  if (max === 0) {
    return (
      <p className="flex h-56 items-center justify-center text-center text-sm text-textMuted">
        No sales in the last six months. Earnings appear here after your first paid enrollment.
      </p>
    );
  }

  return (
    <figure>
      <div className="flex h-48 items-end gap-2 border-b border-line pt-7 sm:gap-6">
        {data.map((point, index) => (
          <button
            key={point.month}
            type="button"
            aria-label={`${monthName(point.month, 'long')}: ${naira(point.amount)}`}
            onPointerEnter={() => setActive(index)}
            onPointerLeave={() => setActive(undefined)}
            onFocus={() => setActive(index)}
            onBlur={() => setActive(undefined)}
            className="relative flex h-full flex-1 cursor-default items-end justify-center"
          >
            <span
              className={cn(
                'relative block w-full max-w-12 rounded-t-[4px]',
                index === last ? 'bg-lime' : 'bg-violetLine',
                active === index && 'opacity-80',
                point.amount === 0 && 'min-h-px',
              )}
              style={{ height: `${(point.amount / max) * 100}%` }}
            >
              {(active === index || (active === undefined && index === last)) && (
                <span
                  aria-hidden
                  className="absolute bottom-full left-1/2 z-10 mb-1 -translate-x-1/2 rounded-input border border-line bg-surface2 px-2 py-0.5 text-xs font-semibold whitespace-nowrap"
                >
                  {naira(point.amount)}
                </span>
              )}
            </span>
          </button>
        ))}
      </div>
      <div aria-hidden className="mt-3 flex gap-2 text-center text-xs text-textMuted sm:gap-6">
        {data.map((point) => (
          <span key={point.month} className="flex-1">
            {monthName(point.month)}
          </span>
        ))}
      </div>
      <figcaption className="sr-only">
        Your share of sales for each of the last six months. Each bar names its amount.
      </figcaption>
    </figure>
  );
}
