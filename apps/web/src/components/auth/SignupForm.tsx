'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { signupSchema, type SignupInput, type SignupIntent } from '@nexatech/shared';
import { useForm, useWatch } from 'react-hook-form';

import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { useSignup } from '@/features/useAuth';

import { applyFieldErrors, errorMessage } from './formErrors';
import { OAuthButtons } from './OAuthButtons';

const INTENTS = [
  { value: 'learn', label: 'I want to learn' },
  { value: 'teach', label: 'I want to teach' },
] as const;

export function SignupForm({ initialIntent }: { initialIntent: SignupIntent }) {
  const signup = useSignup();
  const { register, handleSubmit, setError, control, formState } = useForm<SignupInput>({
    resolver: zodResolver(signupSchema),
    defaultValues: { name: '', email: '', password: '', intent: initialIntent },
  });
  const intent = useWatch({ control, name: 'intent' });

  const onSubmit = handleSubmit((values) =>
    signup.mutate(values, {
      onSuccess: () => window.location.assign(values.intent === 'teach' ? '/teach' : '/dashboard'),
      onError: (error) => applyFieldErrors(error, setError),
    }),
  );

  return (
    <div className="space-y-4">
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {signup.isError && <Alert>{errorMessage(signup.error)}</Alert>}
        <fieldset>
          <legend className="sr-only">What brings you to NexaTech?</legend>
          <div className="grid grid-cols-2 gap-1 rounded-pill border border-line p-1">
            {INTENTS.map((option) => (
              <label
                key={option.value}
                className="flex min-h-11 cursor-pointer items-center justify-center rounded-pill text-sm font-semibold text-textMuted has-checked:bg-violet has-checked:text-bg has-focus-visible:outline-1 has-focus-visible:outline-violet"
              >
                <input
                  type="radio"
                  value={option.value}
                  className="sr-only"
                  {...register('intent')}
                />
                {option.label}
              </label>
            ))}
          </div>
        </fieldset>
        <Field
          label="Full name"
          autoComplete="name"
          error={formState.errors.name?.message}
          {...register('name')}
        />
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
          autoComplete="new-password"
          hint="At least 8 characters, including a number."
          error={formState.errors.password?.message}
          {...register('password')}
        />
        <Button type="submit" variant="academy" block disabled={signup.isPending}>
          {signup.isPending ? 'Creating your account…' : 'Create account'}
        </Button>
      </form>
      <OAuthButtons intent={intent} />
    </div>
  );
}
