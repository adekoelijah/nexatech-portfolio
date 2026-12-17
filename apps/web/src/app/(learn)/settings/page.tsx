import type { Metadata } from 'next';

import { AccountSettings } from '@/components/learn/settings/AccountSettings';
import { getAccount } from '@/lib/dashboard';

export const metadata: Metadata = { title: 'Settings' };

export default async function SettingsPage() {
  return <AccountSettings account={await getAccount()} />;
}
