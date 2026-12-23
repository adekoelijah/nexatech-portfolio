import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { SignupView } from '@/components/auth/SignupForm';
import { getOptionalSession } from '@/lib/session';
import { safeRedirectPath } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'Create your account',
  description:
    'Join NexaTech Institute to learn live, ship real projects and earn a certificate employers can verify.',
};

export default async function SignupPage({ searchParams }: PageProps<'/signup'>) {
  const [{ intent, next }, user] = await Promise.all([searchParams, getOptionalSession()]);
  const destination = safeRedirectPath(next);
  if (user) redirect(destination);

  return <SignupView initialIntent={intent === 'teach' ? 'teach' : 'learn'} next={destination} />;
}
