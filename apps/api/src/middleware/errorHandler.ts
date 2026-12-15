import type { ApiError, ApiResult } from '@nexatech/shared';
import type { ErrorRequestHandler } from 'express';

import { logger } from '../config/logger.js';
import { AppError } from '../lib/errors.js';

function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error;

  // Errors raised by express.json().
  const type = typeof error === 'object' && error && 'type' in error ? error.type : undefined;
  if (type === 'entity.parse.failed') {
    return new AppError(400, 'BAD_REQUEST', 'The request body is not valid JSON');
  }
  if (type === 'entity.too.large') {
    return new AppError(413, 'PAYLOAD_TOO_LARGE', 'The request body is too large');
  }
  if (typeof error === 'object' && error && 'code' in error && error.code === 11000) {
    return new AppError(409, 'CONFLICT', 'That already exists');
  }
  return new AppError(500, 'INTERNAL_ERROR', 'Something went wrong. Please try again.');
}

export const errorHandler: ErrorRequestHandler = (error: unknown, req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }
  const appError = toAppError(error);
  if (appError.status === 500) {
    logger.error({ err: error, method: req.method, path: req.path }, 'Unhandled error');
  }
  const body: ApiError = {
    code: appError.code,
    message: appError.message,
    ...(appError.fields && { fields: appError.fields }),
  };
  res.status(appError.status).json({ ok: false, error: body } satisfies ApiResult<never>);
};
