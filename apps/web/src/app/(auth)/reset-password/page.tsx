import type { Metadata } from 'next';

import { RequestResetForm, SetPasswordForm } from '@/components/auth/PasswordForms';

export const metadata: Metadata = { title: 'Reset your password', referrer: 'no-referrer' };

export default async function ResetPasswordPage({ searchParams }: PageProps<'/reset-password'>) {
  const { token } = await searchParams;

  return (
    <div className="space-y-4">
      <h1 className="text-4xl font-bold">
        {typeof token === 'string' ? 'Choose a new password' : 'Reset your password'}
      </h1>
      {typeof token === 'string' ? <SetPasswordForm token={token} /> : <RequestResetForm />}
    </div>
  );
}
