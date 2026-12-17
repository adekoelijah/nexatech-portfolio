import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { SecondFactor } from '@/components/admin/SecondFactor';
import { LogoutButton } from '@/components/shared/LogoutButton';
import { Logo } from '@/components/shared/Logo';
import { getMfaStatus } from '@/lib/admin';

export const metadata: Metadata = { title: 'Admin sign-in' };

export default async function AdminVerifyPage() {
  const status = await getMfaStatus();
  if (status.verified) redirect('/admin');

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-5 py-10">
      <Logo variant="academy" label="Admin" />
      <div className="w-full max-w-md rounded-panel border border-line bg-surface p-6 sm:p-8">
        <SecondFactor enrolled={status.enrolled} hasPassword={status.hasPassword} />
      </div>
      <LogoutButton />
    </main>
  );
}
