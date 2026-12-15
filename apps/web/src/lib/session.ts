import { meSchema, type Me } from '@nexatech/shared';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';

import { apiFetch, ApiRequestError } from './api';

/** The signed-in user, or null. Throws if the API cannot be reached. Cached per request. */
export const getSession = cache(async (): Promise<Me | null> => {
  const cookieStore = await cookies();
  if (!cookieStore.has('nt_access')) return null;

  try {
    return await apiFetch('/auth/me', { schema: meSchema, cookie: cookieStore.toString() });
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 401) return null;
    throw error;
  }
});

/** For public pages, which must keep working when the API is down. */
export async function getOptionalSession(): Promise<Me | null> {
  // Outside the try, so Next.js still sees that this page depends on the request.
  await cookies();
  return getSession().catch(() => null);
}

export async function requireSession(returnTo: string): Promise<Me> {
  const user = await getSession();
  if (!user) redirect(`/login?next=${encodeURIComponent(returnTo)}`);
  return user;
}
