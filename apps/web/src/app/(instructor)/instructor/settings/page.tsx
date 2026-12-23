import type { Metadata } from 'next';

import { AccountSettings } from '@/components/learn/settings/AccountSettings';
import { getAccount } from '@/lib/dashboard';

export const metadata: Metadata = { title: 'Settings' };

export default async function SettingsPage({ searchParams }: PageProps<'/instructor/settings'>) {
  const { connected, error } = await searchParams;
  const notice = [connected, error].find((value) => typeof value === 'string');
  return (
    <AccountSettings account={await getAccount()} notice={notice} returnTo="/instructor/settings" />
  );
}
