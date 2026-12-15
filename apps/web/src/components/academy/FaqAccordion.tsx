'use client';

import { Minus, Plus } from 'lucide-react';
import { useId, useState } from 'react';

import { cn } from '@/lib/utils';

export function FaqAccordion({ items }: { items: { question: string; answer: string }[] }) {
  const base = useId();
  const [open, setOpen] = useState<number | null>(0);

  return (
    <div className="flex flex-col gap-3">
      {items.map((item, i) => {
        const isOpen = open === i;
        return (
          <div
            key={item.question}
            className={cn(
              'rounded-card border transition-colors',
              isOpen
                ? 'border-violetLine bg-violetBg'
                : 'border-line bg-surface hover:border-lineStrong',
            )}
          >
            <h3>
              <button
                type="button"
                id={`${base}-q${i}`}
                aria-expanded={isOpen}
                aria-controls={`${base}-a${i}`}
                onClick={() => setOpen(isOpen ? null : i)}
                className="flex min-h-16 w-full cursor-pointer items-center gap-4 rounded-card px-5 py-4 text-left font-sans text-base font-semibold"
              >
                <span aria-hidden className="font-mono text-xs text-violet">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span className="flex-1">{item.question}</span>
                <span
                  aria-hidden
                  className={cn(
                    'flex size-8 shrink-0 items-center justify-center rounded-pill transition-colors',
                    isOpen ? 'bg-violet text-bg' : 'bg-surface3 text-violet',
                  )}
                >
                  {isOpen ? <Minus className="size-4" /> : <Plus className="size-4" />}
                </span>
              </button>
            </h3>
            {/* Grid rows animate the height without measuring it. */}
            <div
              id={`${base}-a${i}`}
              role="region"
              aria-labelledby={`${base}-q${i}`}
              className={cn(
                'grid transition-[grid-template-rows,opacity] duration-200 motion-reduce:transition-none',
                isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
              )}
            >
              <div className="overflow-hidden">
                <p className="px-5 pb-5 pl-14 text-textSoft">{item.answer}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
