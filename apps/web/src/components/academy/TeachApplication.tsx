'use client';

import { Clock, Wallet } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { Providers } from '@/app/providers';

import { TeachStepper, TeachWizard } from './TeachWizard';

export type TeachState =
  | { kind: 'guest' }
  | { kind: 'unverified'; email: string }
  | { kind: 'staff' }
  | { kind: 'applied'; status: 'PENDING' | 'APPROVED' | 'DECLINED' }
  | { kind: 'ready'; name: string };

function Gate({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="py-4">
      <h3 className="font-display text-2xl font-semibold sm:text-3xl">{title}</h3>
      <div className="mt-3 space-y-5 text-textSoft">{children}</div>
    </div>
  );
}

function Card({
  state,
  onStepChange,
}: {
  state: TeachState;
  onStepChange: (s: number, d: boolean) => void;
}) {
  switch (state.kind) {
    case 'guest':
      return (
        <Gate title="Create an account to apply">
          <p>
            Applications are tied to an account so we can reach you and set up your instructor
            profile. It takes a minute, and you can use Google or GitHub.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button asChild variant="academy">
              <Link href="/signup?intent=teach">Create account and apply</Link>
            </Button>
            <Button asChild variant="secondary">
              <Link href="/login?next=/teach">I have an account</Link>
            </Button>
          </div>
        </Gate>
      );
    case 'unverified':
      return (
        <Gate title="Verify your email first">
          <p>
            We sent a link to <span className="font-semibold text-text">{state.email}</span>. Open
            it, then come back here to apply. This keeps our review queue to real people.
          </p>
          <Button asChild variant="secondary">
            <Link href="/teach">I have verified it</Link>
          </Button>
        </Gate>
      );
    case 'staff':
      return (
        <Gate title="You already have teaching access">
          <p>This account can already create courses, so there is nothing to apply for.</p>
          <Button asChild variant="secondary">
            <Link href="/courses">Browse courses</Link>
          </Button>
        </Gate>
      );
    case 'applied':
      return (
        <Gate
          title={
            state.status === 'APPROVED'
              ? 'You are approved'
              : state.status === 'DECLINED'
                ? 'Not this time'
                : 'Your application is in review'
          }
        >
          <p>
            {state.status === 'APPROVED'
              ? 'Your instructor account is being set up. We will email you the next steps.'
              : state.status === 'DECLINED'
                ? 'We could not take this application forward. Reply to the email we sent you if you would like feedback.'
                : 'We read every application and reply within 5 working days. Nothing more for you to do.'}
          </p>
          {state.status === 'PENDING' && (
            <p className="flex items-center gap-2 text-sm text-textMuted">
              <Clock aria-hidden className="size-4 text-warning" /> Status: pending review
            </p>
          )}
        </Gate>
      );
    case 'ready':
      return <TeachWizard name={state.name} onStepChange={onStepChange} />;
  }
}

/** The apply section: the story and stepper on the left, the form on the right. */
export function TeachApplication({ state }: { state: TeachState }) {
  const [progress, setProgress] = useState({ step: 0, done: false });
  const wizard = state.kind === 'ready';

  return (
    <Providers>
      <div
        id="apply"
        className="mx-auto grid max-w-[1240px] gap-10 px-5 py-12 md:px-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16 lg:py-20"
      >
        <div>
          <p className="font-mono text-xs font-medium tracking-[0.14em] text-violet uppercase">
            Apply
          </p>
          <h2 className="mt-3 font-display text-3xl leading-[1.05] font-bold tracking-tight sm:text-4xl">
            Apply in four short steps.
          </h2>
          <p className="mt-4 max-w-lg text-textSoft">
            You can go back and change any answer before you send it.
          </p>
          <div className="mt-10">
            <TeachStepper current={wizard ? progress.step : 0} done={wizard && progress.done} />
          </div>

          <aside className="mt-10 rounded-card border border-violetLine bg-violetBg p-6">
            <h3 className="flex items-center gap-2 font-display text-lg font-semibold">
              <Wallet aria-hidden className="size-5 text-violet" /> How you get paid
            </h3>
            <p className="mt-2 text-violetBody">
              Every enrolment is split automatically through Paystack, so your share lands in your
              bank account without invoices. We agree your share with you before you publish.
            </p>
          </aside>
        </div>

        <div className="rounded-panel border border-line bg-surface p-6 sm:p-8 lg:self-start">
          <Card state={state} onStepChange={(step, done) => setProgress({ step, done })} />
        </div>
      </div>
    </Providers>
  );
}
