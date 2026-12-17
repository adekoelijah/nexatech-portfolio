'use client';

import { changePasswordSchema } from '@nexatech/shared';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';

import { errorMessage } from '@/components/auth/formErrors';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { useChangePassword } from '@/features/useAccount';
import { ApiRequestError } from '@/lib/api';

const EMPTY = { currentPassword: '', newPassword: '', confirm: '' };
type Errors = Partial<typeof EMPTY> & { form?: string };

export function PasswordForm({ hasPassword }: { hasPassword: boolean }) {
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const change = useChangePassword();
  const router = useRouter();

  const field = (name: keyof typeof EMPTY) => ({
    value: values[name],
    error: errors[name],
    onChange: (event: { target: { value: string } }) => {
      setValues((current) => ({ ...current, [name]: event.target.value }));
      change.reset();
    },
  });

  function save(event: FormEvent) {
    event.preventDefault();
    const parsed = changePasswordSchema.safeParse({
      ...(hasPassword && { currentPassword: values.currentPassword }),
      newPassword: values.newPassword,
    });
    const next: Errors = {};
    if (hasPassword && !values.currentPassword)
      next.currentPassword = 'Enter your current password';
    if (!parsed.success) next.newPassword = parsed.error.issues[0]?.message;
    if (values.confirm !== values.newPassword) next.confirm = 'The passwords do not match';
    setErrors(next);
    if (!parsed.success || Object.keys(next).length > 0) return;

    change.mutate(parsed.data, {
      onSuccess: () => {
        setValues(EMPTY);
        router.refresh();
      },
      onError: (failure) =>
        setErrors(
          failure instanceof ApiRequestError && failure.fields
            ? failure.fields
            : { form: errorMessage(failure) },
        ),
    });
  }

  return (
    <form onSubmit={save} noValidate className="space-y-4">
      {!hasPassword && (
        <p className="text-sm text-textMuted">
          You sign in with a connected account. Set a password to sign in with your email too.
        </p>
      )}
      {hasPassword && (
        <Field
          label="Current password"
          type="password"
          autoComplete="current-password"
          {...field('currentPassword')}
        />
      )}
      <Field
        label="New password"
        type="password"
        autoComplete="new-password"
        hint="At least 8 characters, with a letter and a number."
        {...field('newPassword')}
      />
      <Field
        label="Confirm new password"
        type="password"
        autoComplete="new-password"
        {...field('confirm')}
      />
      {errors.form && <Alert>{errors.form}</Alert>}
      {change.isSuccess && (
        <Alert tone="success">Password saved. Your other devices have been signed out.</Alert>
      )}
      <Button type="submit" variant="academy" disabled={change.isPending}>
        {change.isPending ? 'Saving…' : hasPassword ? 'Change password' : 'Set password'}
      </Button>
    </form>
  );
}
