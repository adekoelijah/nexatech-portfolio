import type { ApiErrorCode, ApiResult } from '@nexatech/shared';
import type { z } from 'zod';

import { env } from './env';

export class ApiRequestError extends Error {
  constructor(
    readonly status: number,
    readonly code: ApiErrorCode,
    message: string,
    readonly fields?: Record<string, string>,
  ) {
    super(message);
    this.name = 'ApiRequestError';
  }
}

interface RequestOptions<T> {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  /** Validates the response data. Omit for endpoints that return nothing. */
  schema?: z.ZodType<T>;
  /** Server only: the incoming request's cookies. */
  cookie?: string;
  /** Server only: the browser's, which admin sessions are tied to. */
  userAgent?: string;
}

/** For these, a 401 is the answer itself rather than an expired access token. */
const NO_REFRESH = ['/auth/login', '/auth/signup', '/auth/refresh', '/auth/logout'];

async function send(
  path: string,
  { method = 'GET', body, cookie, userAgent }: RequestOptions<unknown>,
) {
  const isServer = typeof window === 'undefined';
  const headers = new Headers({ 'X-Requested-With': 'nexatech' });
  if (body !== undefined) headers.set('Content-Type', 'application/json');
  if (cookie) headers.set('Cookie', cookie);
  if (userAgent) headers.set('User-Agent', userAgent);

  return fetch(`${isServer ? env.apiInternalUrl : env.apiUrl}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    credentials: 'include',
    cache: 'no-store',
  });
}

let refreshing: Promise<boolean> | null = null;

/** Refresh tokens work once, so concurrent 401s (and other tabs) must take turns. */
function refreshSession(): Promise<boolean> {
  const run = async () => (await send('/auth/refresh', { method: 'POST' })).ok;
  refreshing ??= (
    'locks' in navigator ? navigator.locks.request('nt-refresh', run) : run()
  ).finally(() => {
    refreshing = null;
  });
  return refreshing;
}

export async function apiFetch<T = null>(
  path: string,
  options: RequestOptions<T> = {},
): Promise<T> {
  let response = await send(path, options);

  // On the server, `proxy.ts` refreshes before rendering, because only it can store new cookies.
  if (response.status === 401 && typeof window !== 'undefined' && !NO_REFRESH.includes(path)) {
    if (await refreshSession()) response = await send(path, options);
  }

  const result = (await response.json().catch(() => null)) as ApiResult<unknown> | null;
  if (!result) {
    throw new ApiRequestError(response.status, 'INTERNAL_ERROR', 'The server sent no response');
  }
  if (!result.ok) {
    const { code, message, fields } = result.error;
    throw new ApiRequestError(response.status, code, message, fields);
  }
  return (options.schema ? options.schema.parse(result.data) : null) as T;
}
