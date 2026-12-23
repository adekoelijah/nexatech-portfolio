'use client';

import type { SignupIntent } from '@nexatech/shared';

import { Button } from '@/components/ui/Button';
import { useOAuthProviders } from '@/features/useAccount';
import { env } from '@/lib/env';

export function GoogleIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-[18px]">
      <path
        fill="#4285F4"
        d="M23.5 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.27-2.09 3.57-5.17 3.57-8.81Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.94-2.91l-3.87-3c-1.07.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.09A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.37-2.28V6.63H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.37l4-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.43-3.43C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.63l4 3.09C6.22 6.86 8.87 4.75 12 4.75Z"
      />
    </svg>
  );
}

export function GitHubIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-[18px] fill-current">
      <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.69 1.25 3.35.96.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.18-3.1-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.18 1.84 1.18 3.1 0 4.42-2.69 5.39-5.26 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" />
    </svg>
  );
}

const PROVIDERS = [
  { id: 'google', name: 'Google', Icon: GoogleIcon },
  { id: 'github', name: 'GitHub', Icon: GitHubIcon },
] as const;

/**
 * The provider buttons followed by a divider. Providers the API has not set up are left out, and
 * nothing shows when none are, so nobody is sent to a sign-in that cannot work. If the check
 * itself fails, every button shows and the API explains the problem after the click.
 */
export function OAuthSection({
  divider,
  ...props
}: Parameters<typeof OAuthButtons>[0] & { divider: string }) {
  const { data, isPending } = useOAuthProviders();
  const enabled = PROVIDERS.filter(({ id }) => !data || data[id]);
  if (!isPending && enabled.length === 0) return null;
  return (
    <>
      <OAuthButtons {...props} loading={isPending} providers={enabled.map(({ id }) => id)} />
      <div className="flex items-center gap-4 text-xs text-textMuted" role="separator">
        <span aria-hidden className="h-px flex-1 bg-line" />
        {divider}
        <span aria-hidden className="h-px flex-1 bg-line" />
      </div>
    </>
  );
}

/** `compact` shows just the provider name, for pages that have room for two buttons in a row. */
export function OAuthButtons({
  intent = 'learn',
  compact = false,
  icons = true,
  next,
  loading = false,
  providers,
}: {
  loading?: boolean;
  providers?: readonly (typeof PROVIDERS)[number]['id'][];
  intent?: SignupIntent;
  compact?: boolean;
  /** Provider logos beside the names. */
  icons?: boolean;
  /** A path on this site to open after signing in. */
  next?: string;
}) {
  // The default landing page needs no mention.
  const target = next && next !== '/dashboard' ? `&next=${encodeURIComponent(next)}` : '';
  const shown = PROVIDERS.filter(({ id }) => !providers || providers.includes(id));
  return (
    <div
      className={`grid gap-3 ${shown.length > 1 || loading ? 'sm:grid-cols-2' : ''}`}
      aria-busy={loading}
    >
      {loading
        ? PROVIDERS.map(({ id }) => (
            <div
              key={id}
              aria-hidden
              className="min-h-[52px] animate-pulse rounded-xl bg-line/40"
            />
          ))
        : shown.map(({ id, name, Icon }) => (
            <Button key={id} asChild variant="secondary" className="min-h-[52px] text-text">
              {/* A full navigation: the API redirects on to the provider. */}
              <a href={`${env.apiUrl}/auth/oauth/${id}?intent=${intent}${target}`}>
                {icons && <Icon />}
                {compact ? name : `Continue with ${name}`}
              </a>
            </Button>
          ))}
    </div>
  );
}
