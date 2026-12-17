'use client';

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';

import { cn } from '@/lib/utils';

export interface LessonTab {
  id: string;
  label: string;
  content: ReactNode;
}

/**
 * Tabs with the lesson's main action on the same row. Every panel stays mounted, so text typed in
 * Notes survives a visit to another tab.
 */
export function LessonTabs({
  tabs,
  action,
  initial,
}: {
  tabs: LessonTab[];
  action?: ReactNode;
  initial?: string;
}) {
  const base = useId();
  const [active, setActive] = useState(initial ?? tabs[0]?.id);
  const buttons = useRef<Record<string, HTMLButtonElement | null>>({});

  function onKeyDown(event: KeyboardEvent, index: number) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    const target = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : undefined;
    const next =
      target ?? (step === undefined ? undefined : (index + step + tabs.length) % tabs.length);
    const tab = next === undefined ? undefined : tabs[next];
    if (!tab) return;
    event.preventDefault();
    setActive(tab.id);
    buttons.current[tab.id]?.focus();
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <div
          role="tablist"
          aria-label="Lesson sections"
          className="-mb-px flex max-w-full overflow-x-auto border-b border-line"
        >
          {tabs.map((tab, index) => (
            <button
              key={tab.id}
              ref={(element) => {
                buttons.current[tab.id] = element;
              }}
              type="button"
              role="tab"
              id={`${base}-tab-${tab.id}`}
              aria-selected={active === tab.id}
              aria-controls={`${base}-panel-${tab.id}`}
              tabIndex={active === tab.id ? 0 : -1}
              onClick={() => setActive(tab.id)}
              onKeyDown={(event) => onKeyDown(event, index)}
              className={cn(
                'min-h-11 shrink-0 cursor-pointer border-b-2 px-4 text-[0.9375rem] transition-colors',
                active === tab.id
                  ? 'border-violet font-semibold text-text'
                  : 'border-transparent text-textMuted hover:text-text',
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
        {action}
      </div>
      {tabs.map((tab) => (
        <div
          key={tab.id}
          role="tabpanel"
          id={`${base}-panel-${tab.id}`}
          aria-labelledby={`${base}-tab-${tab.id}`}
          hidden={active !== tab.id}
          className="pt-6"
        >
          {tab.content}
        </div>
      ))}
    </div>
  );
}
