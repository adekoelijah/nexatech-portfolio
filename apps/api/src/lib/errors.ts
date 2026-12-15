import type { ApiErrorCode } from '@nexatech/shared';

export class AppError extends Error {
  constructor(
    readonly status: number,
    readonly code: ApiErrorCode,
    message: string,
    readonly fields?: Record<string, string>,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export const unauthenticated = (message = 'Sign in to continue') =>
  new AppError(401, 'UNAUTHENTICATED', message);

export const forbidden = (message = 'You do not have access to this') =>
  new AppError(403, 'FORBIDDEN', message);

export const notConfigured = (service: string) =>
  new AppError(503, 'NOT_CONFIGURED', `${service} is not configured on this server`);
