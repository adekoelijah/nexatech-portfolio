'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { emailOnlySchema, loginSchema, type LoginInput } from '@nexatech/shared';
import { useForm } from 'react-hook-form';

import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { useLogin, useMagicLink } from '@/features/useAuth';

import { applyFieldErrors, errorMessage } from './formErrors';

export function LoginForm({ next }: { next: string }) {
  const login = useLogin();
  const magicLink = useMagicLink();
  const { register, handleSubmit, setError, getValues, clearErrors, formState } =
    useForm<LoginInput>({
      resolver: zodResolver(loginSchema),
      defaultValues: { email: '', password: '' },
    });

  const onSubmit = handleSubmit((values) =>
    login.mutate(values, {
      // A full navigation so server components render with the new session.
      onSuccess: () => window.location.assign(next),
      onError: (error) => applyFieldErrors(error, setError),
    }),
  );

  function sendLink() {
    const parsed = emailOnlySchema.safeParse({ email: getValues('email') });
    if (!parsed.success) {
      setError('email', { message: 'Enter your email address first' }, { shouldFocus: true });
      return;
    }
    clearErrors();
    magicLink.mutate(parsed.data);
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {login.isError && <Alert>{errorMessage(login.error)}</Alert>}
      {magicLink.isError && <Alert>{errorMessage(magicLink.error)}</Alert>}
      {magicLink.isSuccess && (
        <Alert tone="success">
          Check your email. If an account exists for that address, a sign-in link is on its way.
        </Alert>
      )}
      <Field
        label="Email"
        type="email"
        autoComplete="email"
        error={formState.errors.email?.message}
        {...register('email')}
      />
      <Field
        label="Password"
        type="password"
        autoComplete="current-password"
        error={formState.errors.password?.message}
        {...register('password')}
      />
      <Button type="submit" variant="academy" block disabled={login.isPending}>
        {login.isPending ? 'Signing in…' : 'Sign in'}
      </Button>
      <Button variant="secondary" block onClick={sendLink} disabled={magicLink.isPending}>
        {magicLink.isPending ? 'Sending…' : 'Email me a sign-in link'}
      </Button>
    </form>
  );
}
