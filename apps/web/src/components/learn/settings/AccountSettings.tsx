import type { Account } from '@nexatech/shared';

import { PageHeader } from '@/components/learn/PageHeader';
import { DeviceList } from '@/components/learn/settings/DeviceList';
import { PasswordForm } from '@/components/learn/settings/PasswordForm';
import { ProfileForm } from '@/components/learn/settings/ProfileForm';
import { SettingsSection } from '@/components/learn/settings/SettingsSection';
import { LogoutButton } from '@/components/shared/LogoutButton';

const PROVIDERS = [
  { id: 'google', name: 'Google' },
  { id: 'github', name: 'GitHub' },
] as const;

const SECTIONS = [
  { id: 'profile', label: 'Profile' },
  { id: 'password', label: 'Password' },
  { id: 'accounts', label: 'Connected accounts' },
  { id: 'devices', label: 'Devices' },
];

export function AccountSettings({ account }: { account: Account }) {
  return (
    <>
      <PageHeader title="Settings" intro="Manage your profile, sign-in methods and devices." />
      <nav aria-label="Settings sections" className="mt-6 mb-2 flex flex-wrap gap-2">
        {SECTIONS.map((section) => (
          <a
            key={section.id}
            href={`#${section.id}`}
            className="flex min-h-11 items-center rounded-pill border border-line px-4 text-sm text-textMuted hover:border-academyLine hover:text-text"
          >
            {section.label}
          </a>
        ))}
      </nav>

      <SettingsSection
        id="profile"
        title="Profile"
        description="How you appear to instructors and on your certificates."
      >
        <ProfileForm name={account.name} email={account.email} verified={account.emailVerified} />
      </SettingsSection>

      <SettingsSection
        id="password"
        title="Password"
        description="Changing it signs you out everywhere else."
      >
        <PasswordForm hasPassword={account.hasPassword} />
      </SettingsSection>

      <SettingsSection
        id="accounts"
        title="Connected accounts"
        description="Other ways you can sign in."
      >
        <ul className="divide-y divide-line">
          {PROVIDERS.map((provider) => {
            const connected = account.providers.includes(provider.id);
            return (
              <li
                key={provider.id}
                className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <span>
                  <span className="block font-medium">{provider.name}</span>
                  <span className="block text-[0.8125rem] text-textMuted">
                    {connected
                      ? `You can sign in with ${provider.name}.`
                      : `Use “Continue with ${provider.name}” with the same email to connect it.`}
                  </span>
                </span>
                <span
                  className={
                    connected
                      ? 'shrink-0 rounded-pill bg-lime/15 px-2.5 py-1 text-xs font-semibold text-lime'
                      : 'shrink-0 rounded-pill bg-surface3 px-2.5 py-1 text-xs font-semibold text-textSoft'
                  }
                >
                  {connected ? 'Connected' : 'Not connected'}
                </span>
              </li>
            );
          })}
        </ul>
      </SettingsSection>

      <SettingsSection
        id="devices"
        title="Devices"
        description="Where your account is signed in. Sign out any you do not recognise."
      >
        <DeviceList sessions={account.sessions} />
      </SettingsSection>

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-8">
        <p className="text-sm text-textMuted">Signed in as {account.email}</p>
        <div className="w-full sm:w-48">
          <LogoutButton />
        </div>
      </div>
    </>
  );
}
