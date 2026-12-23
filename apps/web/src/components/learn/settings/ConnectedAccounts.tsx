'use client';

import type { Account, OAuthProvider } from '@nexatech/shared';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { errorMessage } from '@/components/auth/formErrors';
import { GitHubIcon, GoogleIcon } from '@/components/auth/OAuthButtons';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { useDisconnectProvider } from '@/features/useAccount';
import { env } from '@/lib/env';

const PROVIDERS = [
  { id: 'github', name: 'GitHub', Icon: GitHubIcon, why: 'Sign in with one click.' },
  { id: 'google', name: 'Google', Icon: GoogleIcon, why: 'Sign in with your Google account.' },
] as const;

const NOTICES: Record<string, { tone: 'error' | 'success'; text: string }> = {
  github: { tone: 'success', text: 'GitHub is connected. You can now sign in with it.' },
  google: { tone: 'success', text: 'Google is connected. You can now sign in with it.' },
  oauth_taken: {
    tone: 'error',
    text: 'That account is already connected to another NexaTech user.',
  },
  oauth: { tone: 'error', text: 'We could not connect that account. Please try again.' },
  oauth_not_configured: {
    tone: 'error',
    text: 'Signing in with that provider is not set up on this server yet.',
  },
};

export function ConnectedAccounts({
  account,
  notice,
  returnTo,
}: {
  account: Pick<Account, 'connections' | 'hasPassword'>;
  /** What the provider sent us back with: a provider name or an error code. */
  notice?: string;
  /** The settings page to come back to, since instructors have their own. */
  returnTo: string;
}) {
  const disconnect = useDisconnectProvider();
  const router = useRouter();
  const [confirming, setConfirming] = useState<OAuthProvider>();
  const shown = notice ? NOTICES[notice] : undefined;
  const methods = account.connections.length + (account.hasPassword ? 1 : 0);

  function remove(provider: OAuthProvider) {
    disconnect.mutate(provider, {
      onSuccess: () => {
        setConfirming(undefined);
        router.refresh();
      },
    });
  }

  return (
    <div className="space-y-4">
      {shown && <Alert tone={shown.tone}>{shown.text}</Alert>}
      <ul className="divide-y divide-line">
        {PROVIDERS.map(({ id, name, Icon, why }) => {
          const connection = account.connections.find((item) => item.provider === id);
          // The last way to sign in cannot be removed, or the account would be unreachable.
          const isLast = Boolean(connection) && methods <= 1;
          return (
            <li key={id} className="py-4 first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-full border border-line bg-surface2">
                  <Icon />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{name}</span>
                  <span className="block truncate text-[0.8125rem] text-textMuted">
                    {connection
                      ? connection.username
                        ? `Connected as @${connection.username}`
                        : 'Connected'
                      : why}
                  </span>
                </span>
                {connection ? (
                  <button
                    type="button"
                    disabled={isLast || disconnect.isPending}
                    onClick={() => {
                      disconnect.reset();
                      setConfirming(id);
                    }}
                    className="min-h-11 cursor-pointer rounded-pill border border-lineStrong px-4 text-sm font-semibold text-textSoft hover:text-text disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Disconnect<span className="sr-only"> {name}</span>
                  </button>
                ) : (
                  <Button asChild variant="secondary">
                    {/* A full navigation: the API redirects on to the provider and back. */}
                    <a
                      href={`${env.apiUrl}/auth/oauth/${id}?intent=link&next=${encodeURIComponent(returnTo)}`}
                    >
                      Connect<span className="sr-only"> {name}</span>
                    </a>
                  </Button>
                )}
              </div>
              {isLast && (
                <p className="mt-2 pl-[3.25rem] text-[13px] text-textMuted">
                  This is the only way you can sign in. Set a password first to disconnect it.
                </p>
              )}
              {confirming === id && (
                <div
                  role="alertdialog"
                  aria-label={`Disconnect ${name}`}
                  className="mt-3 rounded-input border border-line bg-bg p-4"
                >
                  <p className="text-sm">
                    Disconnect {name}? You will no longer be able to sign in with it.
                  </p>
                  {disconnect.isError && (
                    <div className="mt-3">
                      <Alert>{errorMessage(disconnect.error)}</Alert>
                    </div>
                  )}
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button
                      variant="secondary"
                      disabled={disconnect.isPending}
                      onClick={() => remove(id)}
                      className="border-danger text-danger"
                    >
                      {disconnect.isPending ? 'Disconnecting…' : 'Yes, disconnect'}
                    </Button>
                    <Button variant="secondary" onClick={() => setConfirming(undefined)}>
                      Keep it
                    </Button>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
