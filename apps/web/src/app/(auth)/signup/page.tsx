import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { SignupView } from '@/components/auth/SignupForm';
import { getOptionalSession } from '@/lib/session';

export const metadata: Metadata = {
  title: 'Create your account',
  description:
    'Join NexaTech Institute to learn live, ship real projects and earn a certificate employers can verify.',
};

export default async function SignupPage({ searchParams }: PageProps<'/signup'>) {
  const [{ intent }, user] = await Promise.all([searchParams, getOptionalSession()]);
  if (user) redirect('/dashboard');

  return <SignupView initialIntent={intent === 'teach' ? 'teach' : 'learn'} />;
}
