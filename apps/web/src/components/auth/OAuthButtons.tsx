import type { SignupIntent } from '@nexatech/shared';

import { Button } from '@/components/ui/Button';
import { env } from '@/lib/env';

export function OAuthButtons({ intent = 'learn' }: { intent?: SignupIntent }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {(['google', 'github'] as const).map((provider) => (
        <Button key={provider} asChild variant="secondary">
          {/* A full navigation: the API redirects on to the provider. */}
          <a href={`${env.apiUrl}/auth/oauth/${provider}?intent=${intent}`}>
            Continue with {provider === 'google' ? 'Google' : 'GitHub'}
          </a>
        </Button>
      ))}
    </div>
  );
}
