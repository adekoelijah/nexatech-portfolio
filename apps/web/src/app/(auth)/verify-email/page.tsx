import type { Metadata } from 'next';

import { AuthShell } from '@/components/auth/AuthShell';
import { VerifyEmail } from '@/components/auth/VerifyEmail';

export const metadata: Metadata = { title: 'Verify your email', referrer: 'no-referrer' };

export default async function VerifyEmailPage({ searchParams }: PageProps<'/verify-email'>) {
  const { token } = await searchParams;

  return (
    <AuthShell>
      <div className="space-y-4">
        <h1 className="text-4xl font-bold">Verify your email</h1>
        {typeof token === 'string' ? (
          <VerifyEmail token={token} />
        ) : (
          <p className="text-textSoft">
            Check your email for a verification link from NexaTech Institute.
          </p>
        )}
      </div>
    </AuthShell>
  );
}
