import type { Account } from '@nexatech/shared';
import { BadgeCheck, Bell, KeyRound, Link2, MonitorSmartphone, UserRound } from 'lucide-react';

import { PageHeader } from '@/components/learn/PageHeader';
import { ConnectedAccounts } from '@/components/learn/settings/ConnectedAccounts';
import { DeviceList } from '@/components/learn/settings/DeviceList';
import { NotificationsForm } from '@/components/learn/settings/NotificationsForm';
import { PasswordForm } from '@/components/learn/settings/PasswordForm';
import { ProfileForm } from '@/components/learn/settings/ProfileForm';
import { SettingsSection } from '@/components/learn/settings/SettingsSection';
import { LogoutButton } from '@/components/shared/LogoutButton';

const SECTIONS = [
  { id: 'profile', label: 'Profile', Icon: UserRound },
  { id: 'notifications', label: 'Notifications', Icon: Bell },
  { id: 'accounts', label: 'Connected accounts', Icon: Link2 },
  { id: 'password', label: 'Password', Icon: KeyRound },
  { id: 'devices', label: 'Devices', Icon: MonitorSmartphone },
];

function initials(name: string): string {
  const letters = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '');
  return letters.join('') || '?';
}

export function AccountSettings({
  account,
  notice,
  returnTo = '/settings',
}: {
  account: Account;
  /** A provider name or error code the API sent back after connecting an account. */
  notice?: string;
  returnTo?: string;
}) {
  const github = account.connections.find((item) => item.provider === 'github');

  return (
    <>
      <PageHeader title="Settings" intro="Manage your profile, sign-in methods and devices." />

      <div className="mt-6 flex flex-wrap items-center gap-4 rounded-card border border-line bg-surface p-5">
        <span
          aria-hidden
          className="grid size-16 shrink-0 place-items-center rounded-full bg-violet/20 text-xl font-bold text-violet"
        >
          {initials(account.name)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-bold">{account.name}</p>
          <p className="flex flex-wrap items-center gap-x-2 text-sm text-textMuted">
            <span className="break-all">{account.email}</span>
            {account.emailVerified ? (
              <span className="inline-flex items-center gap-1 text-lime">
                <BadgeCheck aria-hidden className="size-4" /> Verified
              </span>
            ) : (
              <span className="text-warning">Not verified</span>
            )}
          </p>
          {account.headline && <p className="mt-1 text-sm text-textSoft">{account.headline}</p>}
        </div>
        {github?.username && (
          <a
            href={`https://github.com/${encodeURIComponent(github.username)}`}
            target="_blank"
            rel="noreferrer noopener"
            className="min-h-11 content-center text-sm font-semibold text-violet hover:opacity-80"
          >
            @{github.username} on GitHub
          </a>
        )}
      </div>

      <div className="mt-8 lg:grid lg:grid-cols-[13rem_minmax(0,1fr)] lg:items-start lg:gap-10">
        <nav
          aria-label="Settings sections"
          className="mb-6 flex gap-2 overflow-x-auto pb-1 lg:sticky lg:top-6 lg:mb-0 lg:flex-col lg:gap-1 lg:overflow-visible"
        >
          {SECTIONS.map(({ id, label, Icon }) => (
            <a
              key={id}
              href={`#${id}`}
              className="flex min-h-11 shrink-0 items-center gap-2.5 rounded-pill border border-line px-4 text-sm text-textMuted hover:border-academyLine hover:text-text lg:rounded-input lg:border-transparent"
            >
              <Icon aria-hidden className="size-4" />
              {label}
            </a>
          ))}
        </nav>

        <div className="max-w-3xl min-w-0 space-y-6">
          <SettingsSection
            id="profile"
            title="Profile"
            description="How you appear to instructors and on your certificates."
          >
            <ProfileForm
              saved={{
                name: account.name,
                headline: account.headline,
                bio: account.bio,
                timezone: account.timezone,
              }}
            />
          </SettingsSection>

          <SettingsSection
            id="notifications"
            title="Notifications"
            description="Choose which emails you get. Changes save as you make them."
          >
            <NotificationsForm initial={account.notifications} />
          </SettingsSection>

          <SettingsSection
            id="accounts"
            title="Connected accounts"
            description="Sign in faster with GitHub or Google."
          >
            <ConnectedAccounts account={account} notice={notice} returnTo={returnTo} />
          </SettingsSection>

          <SettingsSection
            id="password"
            title="Password"
            description="Changing it signs you out everywhere else."
          >
            <PasswordForm hasPassword={account.hasPassword} />
          </SettingsSection>

          <SettingsSection
            id="devices"
            title="Devices"
            description="Where your account is signed in. Sign out any you do not recognise."
          >
            <DeviceList sessions={account.sessions} />
          </SettingsSection>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <p className="text-sm text-textMuted">Signed in as {account.email}</p>
            <div className="w-full sm:w-48">
              <LogoutButton />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
