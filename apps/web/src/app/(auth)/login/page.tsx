import type { Metadata } from 'next';
import Link from 'next/link';

import { LoginForm } from '@/components/auth/LoginForm';
import { OAuthButtons } from '@/components/auth/OAuthButtons';
import { Alert } from '@/components/ui/Alert';
import { safeRedirectPath } from '@/lib/utils';

export const metadata: Metadata = { title: 'Sign in' };

const ERRORS: Record<string, string> = {
  invalid_link: 'That sign-in link is invalid or has expired. Request a new one.',
  oauth: 'Sign-in with that provider did not complete. Please try again.',
  oauth_email: 'That account has no verified email address we can use.',
  oauth_not_configured: 'That sign-in method is not set up yet.',
};

export default async function LoginPage({ searchParams }: PageProps<'/login'>) {
  const { next, error } = await searchParams;

  return (
    <div className="space-y-4">
      <h1 className="text-4xl font-bold">Sign in</h1>
      {typeof error === 'string' && ERRORS[error] && <Alert>{ERRORS[error]}</Alert>}
      <LoginForm next={safeRedirectPath(next)} />
      <OAuthButtons />
      <p className="flex flex-wrap justify-between gap-2 text-sm text-textMuted">
        <Link href="/reset-password" className="inline-flex min-h-11 items-center underline">
          Forgot password?
        </Link>
        <Link href="/signup" className="inline-flex min-h-11 items-center underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}
