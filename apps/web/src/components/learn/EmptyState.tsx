import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

export function EmptyState({
  icon: Icon,
  title,
  children,
}: {
  icon: LucideIcon;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="rounded-card border border-dashed border-lineStrong p-8 text-center">
      <span className="mx-auto flex size-16 items-center justify-center rounded-card bg-violetSurface text-violet">
        <Icon aria-hidden className="size-7" />
      </span>
      <p className="mt-4 text-lg font-semibold">{title}</p>
      <div className="mt-1 text-textMuted">{children}</div>
    </div>
  );
}
