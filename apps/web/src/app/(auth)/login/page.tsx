import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { LoginView } from '@/components/auth/LoginForm';
import { getOptionalSession } from '@/lib/session';
import { safeRedirectPath } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'Log in',
  description: 'Log in to NexaTech Institute and pick up where you left off.',
  robots: { index: false },
};

const ERRORS: Record<string, string> = {
  invalid_link: 'That login link is invalid or has expired. Request a new one.',
  oauth: 'Sign-in with that provider did not complete. Please try again.',
  oauth_email: 'That account has no verified email address we can use.',
  oauth_not_configured: 'That sign-in method is not set up yet.',
};

export default async function LoginPage({ searchParams }: PageProps<'/login'>) {
  const [{ next, error }, user] = await Promise.all([searchParams, getOptionalSession()]);
  const destination = safeRedirectPath(next);
  if (user) redirect(destination);

  return (
    <LoginView next={destination} notice={typeof error === 'string' ? ERRORS[error] : undefined} />
  );
}
