'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  emailOnlySchema,
  loginSchema,
  type EmailOnlyInput,
  type LoginInput,
} from '@nexatech/shared';
import { ArrowLeft, Mail } from 'lucide-react';
import Link from 'next/link';
import { useId, useState } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';

import { Logo } from '@/components/shared/Logo';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { useForgotPassword, useLogin, useMagicLink } from '@/features/useAuth';

import { applyFieldErrors, errorMessage } from './formErrors';
import { OAuthButtons } from './OAuthButtons';

type Mode = 'login' | 'reset' | 'reset-sent' | 'link-sent';

const LINK_LIFETIME = '30 minutes';

/** The page frame: the form on the left, a preview of the learner's course on the right. */
function LoginShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[53fr_47fr]">
      <main
        id="main"
        className="flex flex-col px-6 py-6 sm:px-10 lg:px-[clamp(40px,11vw,160px)] lg:py-10"
      >
        <Logo variant="academy" />
        <div className="flex flex-1 items-center py-10">
          <div className="w-full max-w-[440px]">{children}</div>
        </div>
      </main>
      <aside
        aria-hidden
        className="hidden flex-col justify-center border-l border-violetLine bg-violetBg px-[clamp(40px,7vw,128px)] lg:flex"
      >
        <p className="font-mono text-xs tracking-[0.18em] text-violet uppercase">
          Pick up where you left off
        </p>
        <div className="mt-6 max-w-[460px] rounded-panel border border-violetLine bg-violetSurface p-6">
          <p className="flex items-center justify-between gap-4 text-sm text-violetBody">
            <span>Frontend Development with React</span>
            <span>Module 4</span>
          </p>
          <p className="mt-4 font-display text-2xl leading-tight font-bold">
            Live class: state, hooks and forms
          </p>
          <div className="mt-5 h-2 rounded-pill bg-violetLine">
            <div className="h-full w-[62%] rounded-pill bg-violet" />
          </div>
          <p className="mt-5 text-sm text-violetBody">
            Course progress shown here after you log in
          </p>
        </div>
        <p className="mt-8 max-w-[460px] font-display text-3xl leading-snug text-violetBody">
          Learn from the work, not the slides.
        </p>
      </aside>
    </div>
  );
}

function Sent({
  title,
  children,
  onBack,
}: {
  title: string;
  children: React.ReactNode;
  onBack: () => void;
}) {
  return (
    <div role="status">
      <span className="flex size-16 items-center justify-center rounded-card bg-violetSurface text-violet">
        <Mail aria-hidden className="size-7" />
      </span>
      <h1 className="mt-6 text-4xl font-bold">{title}</h1>
      <p className="mt-3 text-textSoft">{children}</p>
      <Button variant="secondary" block className="mt-8 min-h-[52px]" onClick={onBack}>
        Back to log in
      </Button>
    </div>
  );
}

function ResetStep({ onBack, onSent }: { onBack: () => void; onSent: (email: string) => void }) {
  const request = useForgotPassword();
  const { register, handleSubmit, setError, formState } = useForm<EmailOnlyInput>({
    resolver: zodResolver(emailOnlySchema),
    defaultValues: { email: '' },
  });

  return (
    <>
      <button
        type="button"
        onClick={onBack}
        className="-ml-1 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-input px-1 text-sm font-medium text-textSoft hover:text-text"
      >
        <ArrowLeft aria-hidden className="size-4" />
        Back to log in
      </button>
      <h1 className="mt-4 text-4xl font-bold">Reset your password</h1>
      <p className="mt-3 text-textSoft">
        Enter your email and we will send you a link to choose a new password.
      </p>
      <form
        noValidate
        className="mt-6 space-y-5"
        onSubmit={handleSubmit((values) =>
          request.mutate(values, {
            onSuccess: () => onSent(values.email),
            onError: (error) => applyFieldErrors(error, setError),
          }),
        )}
      >
        {request.isError && <Alert>{errorMessage(request.error)}</Alert>}
        <Field
          label="Email"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="ada@email.com"
          className="min-h-[52px]"
          error={formState.errors.email?.message}
          {...register('email')}
        />
        <Button type="submit" block className="min-h-[54px] text-base" disabled={request.isPending}>
          {request.isPending ? 'Sending…' : 'Send reset link'}
        </Button>
      </form>
    </>
  );
}

export function LoginView({ next, notice }: { next: string; notice?: string }) {
  const [mode, setMode] = useState<Mode>('login');
  const [sentTo, setSentTo] = useState('');
  const rememberId = useId();
  const login = useLogin();
  const magicLink = useMagicLink();
  const { register, handleSubmit, setError, getValues, clearErrors, formState } = useForm<
    z.input<typeof loginSchema>,
    unknown,
    LoginInput
  >({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', remember: false },
  });
  const { errors } = formState;

  const onSubmit = handleSubmit((values) =>
    login.mutate(values, {
      // A full navigation, so server components render with the new session.
      onSuccess: () => window.location.assign(next),
      onError: (error) => applyFieldErrors(error, setError),
    }),
  );

  function sendLink() {
    const email = getValues('email');
    const parsed = emailOnlySchema.safeParse({ email });
    if (!parsed.success) {
      setError('email', { message: 'Enter your email address first' }, { shouldFocus: true });
      return;
    }
    clearErrors();
    magicLink.mutate(parsed.data, {
      onSuccess: () => {
        setSentTo(parsed.data.email);
        setMode('link-sent');
      },
    });
  }

  const backToLogin = () => {
    magicLink.reset();
    setMode('login');
  };

  return (
    <LoginShell>
      {mode === 'reset' && (
        <ResetStep
          onBack={backToLogin}
          onSent={(email) => {
            setSentTo(email);
            setMode('reset-sent');
          }}
        />
      )}

      {mode === 'reset-sent' && (
        <Sent title="Check your inbox" onBack={backToLogin}>
          If an account exists for{' '}
          <span className="font-semibold break-all text-text">{sentTo}</span>, a reset link is on
          its way. It expires in {LINK_LIFETIME}.
        </Sent>
      )}

      {mode === 'link-sent' && (
        <Sent title="Check your inbox" onBack={backToLogin}>
          If an account exists for{' '}
          <span className="font-semibold break-all text-text">{sentTo}</span>, a login link is on
          its way. It expires in {LINK_LIFETIME}.
        </Sent>
      )}

      {mode === 'login' && (
        <>
          <h1 className="text-4xl font-bold">Welcome back</h1>
          <p className="mt-3 text-textSoft">
            New to NexaTech?{' '}
            <Link href="/signup" className="font-medium text-lime hover:underline">
              Create an account
            </Link>
          </p>

          <div className="mt-6 space-y-5">
            {notice && <Alert>{notice}</Alert>}
            {magicLink.isError && <Alert>{errorMessage(magicLink.error)}</Alert>}

            <OAuthButtons icons={false} />

            <div className="flex items-center gap-4 text-xs text-textMuted" role="separator">
              <span aria-hidden className="h-px flex-1 bg-line" />
              or
              <span aria-hidden className="h-px flex-1 bg-line" />
            </div>

            <form onSubmit={onSubmit} noValidate className="space-y-5">
              {login.isError && <Alert>{errorMessage(login.error)}</Alert>}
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
                autoComplete="current-password"
                placeholder="Your password"
                className="min-h-[52px]"
                error={errors.password?.message}
                labelAction={
                  <button
                    type="button"
                    onClick={() => setMode('reset')}
                    className="min-h-6 cursor-pointer rounded-input text-sm font-semibold text-lime hover:underline"
                  >
                    Forgot password?
                  </button>
                }
                {...register('password')}
              />
              <div className="flex items-center gap-3">
                <input
                  id={rememberId}
                  type="checkbox"
                  className="size-[18px] shrink-0 accent-violet"
                  {...register('remember')}
                />
                <label htmlFor={rememberId} className="text-sm text-textSoft">
                  Keep me logged in
                </label>
              </div>
              <Button
                type="submit"
                block
                className="min-h-[54px] text-base"
                disabled={login.isPending}
              >
                {login.isPending ? 'Logging in…' : 'Log in'}
              </Button>
              <Button
                variant="secondary"
                block
                className="min-h-[54px] text-base"
                onClick={sendLink}
                disabled={magicLink.isPending}
              >
                {magicLink.isPending ? 'Sending…' : 'Email me a login link instead'}
              </Button>
            </form>
          </div>
        </>
      )}
    </LoginShell>
  );
}
