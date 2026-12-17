import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

const twMerge = extendTailwindMerge({
  extend: { theme: { radius: ['card', 'panel', 'band', 'input', 'pill'] } },
});

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/** Only allows paths on this site, so `?next=` cannot send people elsewhere. */
export function safeRedirectPath(value: unknown, fallback = '/dashboard'): string {
  if (typeof value !== 'string' || !value.startsWith('/')) return fallback;
  // `//host` and `/\host` are treated by browsers as another site.
  if (/^\/[/\\]/.test(value) || [...value].some((char) => char.charCodeAt(0) < 32)) return fallback;
  return value;
}
