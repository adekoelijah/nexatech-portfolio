import { formatMoney } from '@nexatech/shared';
import type { z } from 'zod';

/** The first message for each field, keyed by field name. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) errors[issue.path.join('.')] ??= issue.message;
  return errors;
}

export const naira = (amount: number) => formatMoney(Math.round(amount * 100), 'NGN');

/* Date inputs have no time zone; everyone on the platform means West Africa Time. */
const WAT_MS = 60 * 60 * 1000;
export const fromWatInput = (value: string) =>
  value ? new Date(`${value}:00+01:00`).toISOString() : '';
export const toWatInput = (iso: string | null) =>
  iso ? new Date(new Date(iso).getTime() + WAT_MS).toISOString().slice(0, 16) : '';
