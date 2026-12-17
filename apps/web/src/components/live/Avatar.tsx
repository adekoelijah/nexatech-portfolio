import { cn } from '@/lib/utils';

export function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function Avatar({ name, className }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        'flex shrink-0 items-center justify-center rounded-pill bg-violetLine font-display font-bold text-violetBody',
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}
