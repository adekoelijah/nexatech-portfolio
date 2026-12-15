import type { Metadata } from 'next';
import Link from 'next/link';

import { SignupForm } from '@/components/auth/SignupForm';

export const metadata: Metadata = { title: 'Create your account' };

export default async function SignupPage({ searchParams }: PageProps<'/signup'>) {
  const { intent } = await searchParams;

  return (
    <div className="space-y-4">
      <h1 className="text-4xl font-bold">Create your account</h1>
      <SignupForm initialIntent={intent === 'teach' ? 'teach' : 'learn'} />
      <p className="text-sm text-textMuted">
        Already have an account?{' '}
        <Link href="/login" className="inline-flex min-h-11 items-center underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
