import type { z } from 'zod';

import { AppError } from '../lib/errors.js';

/** Validates request input against a shared Zod schema and returns the typed result. */
export function validate<T extends z.ZodType>(schema: T, input: unknown): z.output<T> {
  const result = schema.safeParse(input ?? {});
  if (result.success) return result.data;

  const fields: Record<string, string> = {};
  for (const issue of result.error.issues) {
    fields[issue.path.join('.') || '_'] ??= issue.message;
  }
  throw new AppError(400, 'VALIDATION_ERROR', 'Check the highlighted fields', fields);
}
