import { useId, type ComponentProps } from 'react';

import { cn } from '@/lib/utils';

type Props = (ComponentProps<'select'> | ComponentProps<'textarea'>) & {
  label: string;
  error?: string;
};

const CONTROL =
  'w-full rounded-input border border-lineStrong bg-surface2 px-3.5 text-base text-text placeholder:text-textMuted aria-invalid:border-danger';

function Labelled({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: (ids: { id: string; describedBy?: string }) => React.ReactNode;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-textSoft">
        {label}
      </label>
      {children({ id, describedBy: error ? `${id}-error` : undefined })}
      {error && (
        <p id={`${id}-error`} className="mt-1 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

export function Select({
  label,
  error,
  className,
  children,
  ...props
}: Props & ComponentProps<'select'>) {
  return (
    <Labelled label={label} error={error}>
      {({ id, describedBy }) => (
        <select
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(CONTROL, 'min-h-12', className)}
          {...props}
        >
          {children}
        </select>
      )}
    </Labelled>
  );
}

export function Textarea({
  label,
  error,
  className,
  ...props
}: Omit<Props, 'children'> & ComponentProps<'textarea'>) {
  return (
    <Labelled label={label} error={error}>
      {({ id, describedBy }) => (
        <textarea
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(CONTROL, 'min-h-36 resize-y py-3', className)}
          {...props}
        />
      )}
    </Labelled>
  );
}
