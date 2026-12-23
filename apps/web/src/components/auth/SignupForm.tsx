'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { signupSchema, type SignupIntent } from '@nexatech/shared';
import { Check, Mail } from 'lucide-react';
import Link from 'next/link';
import { useId, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';

import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { useSignup } from '@/features/useAuth';
import { cn } from '@/lib/utils';

import { AuthShell } from './AuthShell';
import { applyFieldErrors, errorMessage } from './formErrors';
import { OAuthSection } from './OAuthButtons';

const formSchema = signupSchema.extend({
  terms: z.boolean().refine((value) => value, 'Accept the terms to create an account'),
});
type FormValues = z.infer<typeof formSchema>;

const INTENTS = [
  { value: 'learn', label: 'I want to learn' },
  { value: 'teach', label: 'I want to teach' },
] as const;

const COPY: Record<
  SignupIntent,
  { headline: string; perks: string[]; submit: string; next: string }
> = {
  learn: {
    headline: 'Start learning the skills tech teams hire for.',
    perks: [
      'Live classes inside the app, with replays',
      'Real projects reviewed by instructors',
      'Certificates employers can verify online',
    ],
    submit: 'Create learner account',
    next: '/dashboard',
  },
  teach: {
    headline: 'Teach what you know. Get paid automatically.',
    perks: [
      'Run live classes inside the app',
      'Payouts are split and sent for you',
      'Every course ends in a project your learners ship',
    ],
    submit: 'Create account and apply to teach',
    next: '/teach',
  },
};

function Perks({ intent }: { intent: SignupIntent }) {
  const copy = COPY[intent];
  return (
    <>
      <h2 className="max-w-md font-display text-4xl leading-[1.08] font-bold tracking-tight xl:text-5xl">
        {copy.headline}
      </h2>
      <ul className="mt-8 space-y-4">
        {copy.perks.map((perk) => (
          <li key={perk} className="flex items-center gap-3 text-violetBody">
            <span
              aria-hidden
              className="flex size-6 shrink-0 items-center justify-center rounded-pill bg-violet text-bg"
            >
              <Check className="size-3.5" strokeWidth={3} />
            </span>
            {perk}
          </li>
        ))}
      </ul>
    </>
  );
}

/** The whole sign-up page: the brand panel changes with the learn/teach switch. */
export function SignupView({
  initialIntent,
  next,
}: {
  initialIntent: SignupIntent;
  /** Where a learner goes once signed up, such as the course they were looking at. */
  next: string;
}) {
  const signup = useSignup();
  const termsId = useId();
  const [done, setDone] = useState<{ email: string } | null>(null);
  const { register, handleSubmit, setError, reset, control, formState } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { name: '', email: '', password: '', intent: initialIntent, terms: false },
  });
  const intent = useWatch({ control, name: 'intent' });
  const copy = COPY[intent];
  const { errors } = formState;

  const onSubmit = handleSubmit((form) => {
    const values = {
      name: form.name,
      email: form.email,
      password: form.password,
      intent: form.intent,
    };
    signup.mutate(values, {
      onSuccess: () => setDone({ email: values.email }),
      onError: (error) => applyFieldErrors(error, setError),
    });
  });

  return (
    <AuthShell panel={<Perks intent={intent} />}>
      {done ? (
        <div role="status" className="text-center lg:text-left">
          <span className="mx-auto flex size-16 items-center justify-center rounded-card bg-violetSurface text-violet lg:mx-0">
            <Mail aria-hidden className="size-7" />
          </span>
          <h1 className="mt-6 text-4xl font-bold">Check your email</h1>
          <p className="mt-3 text-textSoft">
            We sent a verification link to{' '}
            <span className="font-semibold break-all text-text">{done.email}</span>. Open it to
            confirm your address.
          </p>
          <div className="mt-8 flex flex-col gap-3">
            <Button asChild block className="min-h-[52px]">
              <a href={intent === 'teach' ? copy.next : next}>
                {intent === 'teach'
                  ? 'Continue to my application'
                  : next === '/dashboard'
                    ? 'Continue to my dashboard'
                    : 'Continue'}
              </a>
            </Button>
            <Button
              variant="secondary"
              block
              className="min-h-[52px]"
              onClick={() => {
                reset({ name: '', email: '', password: '', intent, terms: false });
                signup.reset();
                setDone(null);
              }}
            >
              Use a different email
            </Button>
          </div>
        </div>
      ) : (
        <>
          <h1 className="text-4xl font-bold">Create your account</h1>
          <p className="mt-3 text-textSoft">
            Already have one?{' '}
            <Link
              href={next === '/dashboard' ? '/login' : `/login?next=${encodeURIComponent(next)}`}
              className="font-medium text-lime hover:underline"
            >
              Log in
            </Link>
          </p>

          <form onSubmit={onSubmit} noValidate className="mt-6 space-y-5">
            {signup.isError && <Alert>{errorMessage(signup.error)}</Alert>}

            <fieldset>
              <legend className="sr-only">What brings you to NexaTech?</legend>
              <div className="grid grid-cols-2 gap-1.5 rounded-card border border-line bg-surface p-1.5">
                {INTENTS.map((option) => (
                  <label
                    key={option.value}
                    className={cn(
                      'flex min-h-11 cursor-pointer items-center justify-center rounded-input text-[15px] font-semibold transition-colors has-focus-visible:ring-4 has-focus-visible:ring-violet/30',
                      intent === option.value
                        ? 'bg-violet text-bg'
                        : 'text-textSoft hover:text-text',
                    )}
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

            <OAuthSection intent={intent} compact next={next} divider="or with email" />

            <Field
              label="Full name"
              autoComplete="name"
              placeholder="Ada Okafor"
              className="min-h-[52px]"
              error={errors.name?.message}
              {...register('name')}
            />
            <Field
              label="Email"
              type="email"
              autoComplete="email"
              inputMode="email"
              placeholder="ada@email.com"
              className="min-h-[52px]"
              error={errors.email?.message}
              {...register('email')}
            />
            <Field
              label="Password"
              type="password"
              autoComplete="new-password"
              placeholder="At least 8 characters"
              hint="Use 8 or more characters with a number."
              className="min-h-[52px]"
              error={errors.password?.message}
              {...register('password')}
            />

            <div>
              <div className="flex items-start gap-3">
                <input
                  id={termsId}
                  type="checkbox"
                  className="mt-0.5 size-[18px] shrink-0 accent-violet"
                  aria-invalid={errors.terms ? true : undefined}
                  aria-describedby={errors.terms ? `${termsId}-error` : undefined}
                  {...register('terms')}
                />
                <label htmlFor={termsId} className="text-sm text-textSoft">
                  I agree to the{' '}
                  <Link
                    href="/terms"
                    target="_blank"
                    className="font-medium text-lime hover:underline"
                  >
                    Terms
                  </Link>{' '}
                  and{' '}
                  <Link
                    href="/privacy"
                    target="_blank"
                    className="font-medium text-lime hover:underline"
                  >
                    Privacy Policy
                  </Link>
                  .
                </label>
              </div>
              {errors.terms && (
                <p id={`${termsId}-error`} className="mt-1.5 text-sm text-danger">
                  {errors.terms.message}
                </p>
              )}
            </div>

            <Button
              type="submit"
              block
              className="min-h-[54px] text-base"
              disabled={signup.isPending}
            >
              {signup.isPending ? 'Creating your account…' : copy.submit}
            </Button>
          </form>
        </>
      )}
    </AuthShell>
  );
}
