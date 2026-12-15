import { redirect } from 'next/navigation';

import { getSession } from '@/lib/session';
import { safeRedirectPath } from '@/lib/utils';

/** Where the API sends people after OAuth or an email link, once cookies are set. */
export default async function AuthCallbackPage({ searchParams }: PageProps<'/auth/callback'>) {
  const { next } = await searchParams;
  const user = await getSession();
  redirect(user ? safeRedirectPath(next) : '/login?error=oauth');
}
