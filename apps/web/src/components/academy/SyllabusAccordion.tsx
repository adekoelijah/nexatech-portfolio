'use client';

import { useId, useState } from 'react';

import { cn } from '@/lib/utils';

export interface SyllabusModule {
  title: string;
  lessons: { title: string; type: string }[];
}

export function SyllabusAccordion({ modules }: { modules: SyllabusModule[] }) {
  const base = useId();
  const [open, setOpen] = useState<number | null>(0);

  return (
    <div className="overflow-hidden rounded-card border border-line bg-surface">
      {modules.map((module, i) => {
        const isOpen = open === i;
        return (
          <div key={module.title} className={cn(i > 0 && 'border-t border-line')}>
            <h3>
              <button
                type="button"
                id={`${base}-h${i}`}
                aria-expanded={isOpen}
                aria-controls={`${base}-p${i}`}
                onClick={() => setOpen(isOpen ? null : i)}
                className="flex min-h-16 w-full cursor-pointer items-center gap-4 px-5 py-4 text-left font-sans text-base font-semibold hover:bg-surface2 focus-visible:bg-surface2"
              >
                <span aria-hidden className="font-mono text-xs text-violet">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span className="flex-1">{module.title}</span>
                <span className="text-sm font-normal text-textMuted">
                  {isOpen
                    ? 'Hide'
                    : `${module.lessons.length} ${module.lessons.length === 1 ? 'lesson' : 'lessons'}`}
                </span>
              </button>
            </h3>
            <div
              id={`${base}-p${i}`}
              role="region"
              aria-labelledby={`${base}-h${i}`}
              className={cn(
                'grid transition-[grid-template-rows,opacity] duration-200 motion-reduce:transition-none',
                isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
              )}
            >
              <div className="overflow-hidden">
                <ul className="pb-3">
                  {module.lessons.map((lesson) => (
                    <li
                      key={lesson.title}
                      className="flex items-center justify-between gap-4 py-2 pr-5 pl-14 text-textSoft"
                    >
                      <span>{lesson.title}</span>
                      <span className="shrink-0 text-sm text-textMuted">{lesson.type}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
