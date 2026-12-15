import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';

import { ApiRequestError } from '@/lib/api';

/** Puts the API's per-field messages on the inputs they belong to. */
export function applyFieldErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
): void {
  if (!(error instanceof ApiRequestError) || !error.fields) return;
  for (const [field, message] of Object.entries(error.fields)) {
    setError(field as Path<T>, { message });
  }
}

export function errorMessage(error: unknown): string {
  return error instanceof ApiRequestError
    ? error.message
    : 'We could not reach the server. Check your connection and try again.';
}
