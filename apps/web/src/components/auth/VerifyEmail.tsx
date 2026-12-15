'use client';

import Link from 'next/link';

import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { useVerifyEmail } from '@/features/useAuth';

import { errorMessage } from './formErrors';

/** Verification needs a click, so email scanners that open links cannot use the token up. */
export function VerifyEmail({ token }: { token: string }) {
  const verify = useVerifyEmail();

  if (verify.isSuccess) {
    return (
      <div className="space-y-4">
        <Alert tone="success">Your email is verified.</Alert>
        <Button asChild variant="academy" block>
          <Link href="/dashboard">Go to my dashboard</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {verify.isError && (
        <Alert>
          {errorMessage(verify.error)}. You can{' '}
          <Link href="/login">sign in with an email link</Link> to verify your address instead.
        </Alert>
      )}
      <Button
        variant="academy"
        block
        onClick={() => verify.mutate({ token })}
        disabled={verify.isPending}
      >
        {verify.isPending ? 'Verifying…' : 'Verify my email'}
      </Button>
    </div>
  );
}
