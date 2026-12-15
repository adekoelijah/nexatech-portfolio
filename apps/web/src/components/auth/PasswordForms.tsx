'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  emailOnlySchema,
  resetPasswordSchema,
  type EmailOnlyInput,
  type ResetPasswordInput,
} from '@nexatech/shared';
import Link from 'next/link';
import { useForm } from 'react-hook-form';

import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { useForgotPassword, useResetPassword } from '@/features/useAuth';

import { applyFieldErrors, errorMessage } from './formErrors';

export function RequestResetForm() {
  const request = useForgotPassword();
  const { register, handleSubmit, setError, formState } = useForm<EmailOnlyInput>({
    resolver: zodResolver(emailOnlySchema),
    defaultValues: { email: '' },
  });

  if (request.isSuccess) {
    return (
      <Alert tone="success">
        Check your email. If an account exists for that address, a reset link is on its way. It
        expires in 30 minutes.
      </Alert>
    );
  }

  return (
    <form
      onSubmit={handleSubmit((values) =>
        request.mutate(values, { onError: (error) => applyFieldErrors(error, setError) }),
      )}
      noValidate
      className="space-y-4"
    >
      {request.isError && <Alert>{errorMessage(request.error)}</Alert>}
      <Field
        label="Email"
        type="email"
        autoComplete="email"
        error={formState.errors.email?.message}
        {...register('email')}
      />
      <Button type="submit" variant="academy" block disabled={request.isPending}>
        {request.isPending ? 'Sending…' : 'Send reset link'}
      </Button>
    </form>
  );
}

export function SetPasswordForm({ token }: { token: string }) {
  const reset = useResetPassword();
  const { register, handleSubmit, formState } = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { token, password: '' },
  });

  if (reset.isSuccess) {
    return (
      <div className="space-y-4">
        <Alert tone="success">Your password has been changed.</Alert>
        <Button asChild variant="academy" block>
          <Link href="/login">Sign in</Link>
        </Button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit((values) => reset.mutate(values))}
      noValidate
      className="space-y-4"
    >
      {reset.isError && <Alert>{errorMessage(reset.error)}</Alert>}
      {formState.errors.token && <Alert>This reset link is incomplete. Request a new one.</Alert>}
      <Field
        label="New password"
        type="password"
        autoComplete="new-password"
        hint="At least 8 characters, including a number."
        error={formState.errors.password?.message}
        {...register('password')}
      />
      <Button type="submit" variant="academy" block disabled={reset.isPending}>
        {reset.isPending ? 'Saving…' : 'Set new password'}
      </Button>
    </form>
  );
}
