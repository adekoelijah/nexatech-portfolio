'use client';

import { cn } from '@/lib/utils';

/** An on/off setting. The label and hint are announced together with its state. */
export function Switch({
  checked,
  onChange,
  label,
  hint,
  disabled,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  hint?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="flex min-h-14 w-full cursor-pointer items-center justify-between gap-4 py-3 text-left disabled:cursor-not-allowed disabled:opacity-60"
    >
      <span className="min-w-0">
        <span className="block font-medium">{label}</span>
        {hint && <span className="mt-0.5 block text-[0.8125rem] text-textMuted">{hint}</span>}
      </span>
      <span
        aria-hidden
        className={cn(
          'relative h-7 w-12 shrink-0 rounded-pill border transition-colors duration-200',
          checked ? 'border-violet bg-violet' : 'border-lineStrong bg-surface3',
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 left-0.5 size-6 rounded-full bg-text transition-transform duration-200',
            checked && 'translate-x-5 bg-bg',
          )}
        />
      </span>
    </button>
  );
}
