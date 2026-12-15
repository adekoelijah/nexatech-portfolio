import type { ApiResult } from '@nexatech/shared';
import type { Response } from 'express';

export function sendData<T>(res: Response, data: T, status = 200): void {
  const body: ApiResult<T> = { ok: true, data };
  res.status(status).json(body);
}
