'use client';

import { useId, useState, type ComponentProps, type ReactNode } from 'react';

import { cn } from '@/lib/utils';

type FieldProps = ComponentProps<'input'> & {
  label: string;
  error?: string;
  hint?: string;
  /** Shown opposite the label, for example a Forgot password link. */
  labelAction?: ReactNode;
};

/** A labelled input. The error and hint are announced with the field. */
export function Field({
  label,
  error,
  hint,
  labelAction,
  className,
  type = 'text',
  ...props
}: FieldProps) {
  const id = useId();
  const [revealed, setRevealed] = useState(false);
  const isPassword = type === 'password';
  const describedBy = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(' ');

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-3">
        <label htmlFor={id} className="block text-sm font-medium text-textSoft">
          {label}
        </label>
        {labelAction}
      </div>
      <div className="relative">
        <input
          id={id}
          type={isPassword && revealed ? 'text' : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          className={cn(
            'min-h-11 w-full rounded-input border border-lineStrong bg-surface px-4 text-base text-text outline-none placeholder:text-textMuted focus:border-violet focus:ring-4 focus:ring-violet/25 aria-invalid:border-danger',
            isPassword && 'pr-20',
            className,
          )}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setRevealed((value) => !value)}
            aria-pressed={revealed}
            className="absolute top-1/2 right-2 min-h-9 -translate-y-1/2 cursor-pointer rounded-input bg-surface3 px-3 text-xs font-semibold text-textSoft hover:text-text focus-visible:ring-4 focus-visible:ring-violet/30"
          >
            {revealed ? 'Hide' : 'Show'}
          </button>
        )}
      </div>
      {hint && (
        <p id={`${id}-hint`} className="mt-1.5 text-[13px] text-textMuted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
