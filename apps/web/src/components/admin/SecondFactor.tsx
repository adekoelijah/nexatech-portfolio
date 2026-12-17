'use client';

import { mfaSetupSchema, recoveryCodesSchema } from '@nexatech/shared';
import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';

import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { apiFetch, ApiRequestError } from '@/lib/api';

export function RecoveryCodes({ codes }: { codes: string[] }) {
  return (
    <ul
      aria-label="Recovery codes"
      className="grid grid-cols-2 gap-2 rounded-input bg-bg p-4 font-mono text-sm"
    >
      {codes.map((code) => (
        <li key={code}>{code}</li>
      ))}
    </ul>
  );
}

export function SecondFactor({
  enrolled,
  hasPassword,
}: {
  enrolled: boolean;
  hasPassword: boolean;
}) {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const enter = () => {
    router.replace('/admin');
    router.refresh();
  };

  const setup = useMutation({
    mutationFn: () =>
      apiFetch('/admin/security/enrol', {
        method: 'POST',
        body: hasPassword ? { password } : {},
        schema: mfaSetupSchema,
      }),
  });
  const confirm = useMutation({
    mutationFn: () =>
      apiFetch('/admin/security/confirm', {
        method: 'POST',
        body: { code },
        schema: recoveryCodesSchema,
      }),
  });
  const verify = useMutation({
    mutationFn: () => apiFetch('/admin/security/verify', { method: 'POST', body: { code } }),
    onSuccess: enter,
  });

  const message = (error: Error | null) =>
    error instanceof ApiRequestError
      ? (Object.values(error.fields ?? {})[0] ?? error.message)
      : error?.message;
  const submit = (run: () => void) => (event: FormEvent) => {
    event.preventDefault();
    run();
  };
  const codeField = (label: string, error: Error | null, long = false) => (
    <Field
      label={label}
      inputMode={long ? 'text' : 'numeric'}
      autoComplete="one-time-code"
      maxLength={long ? 20 : 6}
      value={code}
      error={message(error)}
      onChange={(e) => setCode(e.target.value.trim())}
    />
  );

  if (confirm.data) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Save your recovery codes</h1>
        <p className="text-sm text-textMuted">
          Each one signs you in once if you lose your phone. They are shown only now. Keep them
          somewhere safe, away from your password.
        </p>
        <RecoveryCodes codes={confirm.data.recoveryCodes} />
        <Button block onClick={enter}>
          I have saved them
        </Button>
      </div>
    );
  }

  if (enrolled) {
    return (
      <form onSubmit={submit(() => verify.mutate())} noValidate className="space-y-4">
        <h1 className="text-2xl font-bold">Enter your sign-in code</h1>
        <p className="text-sm text-textMuted">
          Open your authenticator app. You can also use one of your recovery codes.
        </p>
        {codeField('Code', verify.error, true)}
        <Button type="submit" block disabled={verify.isPending || code.length < 6}>
          Continue
        </Button>
      </form>
    );
  }

  if (!setup.data) {
    return (
      <form onSubmit={submit(() => setup.mutate())} noValidate className="space-y-4">
        <h1 className="text-2xl font-bold">Set up two-step sign-in</h1>
        <p className="text-sm text-textMuted">
          The admin console handles money and accounts, so a password alone is not enough. You will
          need an authenticator app on your phone.
        </p>
        {hasPassword && (
          <Field
            label="Your password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        )}
        {setup.error && (
          <p role="alert" className="text-sm text-danger">
            {message(setup.error)}
          </p>
        )}
        <Button type="submit" block disabled={setup.isPending}>
          Start setup
        </Button>
      </form>
    );
  }

  return (
    <form onSubmit={submit(() => confirm.mutate())} noValidate className="space-y-4">
      <h1 className="text-2xl font-bold">Add the key to your app</h1>
      <p className="text-sm text-textMuted">
        In your authenticator app, choose to enter a setup key, then type this one. Pick
        “time-based”.
      </p>
      <p
        data-testid="totp-secret"
        className="rounded-input bg-bg p-4 text-center font-mono text-base tracking-wider [overflow-wrap:anywhere]"
      >
        {setup.data.secret.match(/.{1,4}/g)?.join(' ')}
      </p>
      <a
        href={setup.data.otpauthUrl}
        className="flex min-h-11 items-center text-sm text-violetBody underline"
      >
        On this phone? Open in your authenticator app
      </a>
      {codeField('6-digit code from the app', confirm.error)}
      <Button type="submit" block disabled={confirm.isPending || code.length !== 6}>
        Turn on two-step sign-in
      </Button>
    </form>
  );
}
