'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  BANKS,
  TEACH_TOPICS,
  teachApplicationSchema,
  type TeachApplicationInput,
} from '@nexatech/shared';
import { ArrowLeft, ArrowRight, Check, Lock, Send } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useForm, useWatch, type FieldPath } from 'react-hook-form';
import type { z } from 'zod';

import { applyFieldErrors, errorMessage } from '@/components/auth/formErrors';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Select, Textarea } from '@/components/ui/Select';
import { useApplyToTeach } from '@/features/useTeach';
import { cn } from '@/lib/utils';

type FormInput = z.input<typeof teachApplicationSchema>;
type FormField = FieldPath<FormInput>;

export const TEACH_STEPS = [
  {
    title: 'About you',
    blurb: 'Who you are and where your work lives.',
    fields: ['headline', 'bio', 'portfolioUrl'] as FormField[],
  },
  {
    title: 'What you’ll teach',
    blurb: 'Your topics and the course you have in mind.',
    fields: ['topics', 'courseIdea', 'sampleVideoUrl'] as FormField[],
  },
  {
    title: 'Payout details',
    blurb: 'Where your earnings are sent.',
    fields: ['bankCode', 'accountNumber', 'accountName', 'terms'] as FormField[],
  },
  {
    title: 'Review and submit',
    blurb: 'Check everything, then send it.',
    fields: [] as FormField[],
  },
];

/** The vertical stepper beside the form. It is also the progress readout for screen readers. */
export function TeachStepper({ current, done }: { current: number; done: boolean }) {
  return (
    <ol className="space-y-1">
      {TEACH_STEPS.map((step, i) => {
        const complete = done || i < current;
        const active = !done && i === current;
        return (
          <li
            key={step.title}
            aria-current={active ? 'step' : undefined}
            className="relative flex gap-4 pb-6 last:pb-0"
          >
            {i < TEACH_STEPS.length - 1 && (
              <span
                aria-hidden
                className={cn(
                  'absolute top-9 left-[17px] h-[calc(100%-2.25rem)] w-px',
                  complete ? 'bg-lime/60' : 'bg-violetLine',
                )}
              />
            )}
            <span
              aria-hidden
              className={cn(
                'flex size-9 shrink-0 items-center justify-center rounded-pill border text-sm font-semibold transition-colors',
                complete && 'border-lime bg-lime text-bg',
                active && 'border-violet bg-violet text-bg',
                !complete && !active && 'border-violetLine text-violetBody',
              )}
            >
              {complete ? <Check className="size-4" /> : i + 1}
            </span>
            <span className="pt-1">
              <span
                className={cn('block font-semibold', !complete && !active && 'text-violetBody')}
              >
                {step.title}
                <span className="sr-only">
                  {complete ? ' (done)' : active ? ' (current step)' : ''}
                </span>
              </span>
              <span className="mt-0.5 hidden text-sm text-violetBody sm:block">{step.blurb}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function ReviewRow({
  label,
  children,
  onEdit,
}: {
  label: string;
  children: ReactNode;
  onEdit: () => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-line py-4 last:border-0">
      <div className="min-w-0">
        <dt className="text-sm text-textMuted">{label}</dt>
        <dd className="mt-1 break-words text-textSoft">{children}</dd>
      </div>
      <button
        type="button"
        onClick={onEdit}
        className="min-h-11 shrink-0 cursor-pointer px-2 text-sm font-semibold text-lime hover:opacity-80"
      >
        Edit<span className="sr-only"> {label}</span>
      </button>
    </div>
  );
}

export function TeachWizard({
  name,
  onStepChange,
}: {
  name: string;
  onStepChange: (step: number, done: boolean) => void;
}) {
  const [step, setStepState] = useState(0);
  const [sent, setSent] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const mounted = useRef(false);
  const apply = useApplyToTeach();

  const { register, handleSubmit, trigger, setValue, setError, control, formState } = useForm<
    FormInput,
    unknown,
    TeachApplicationInput
  >({
    resolver: zodResolver(teachApplicationSchema),
    defaultValues: { topics: [], bankCode: '', accountNumber: '', accountName: '' },
    mode: 'onTouched',
  });
  const { errors } = formState;
  const values = useWatch({ control });
  const topics = values.topics ?? [];

  // Moving the focus keeps keyboard and screen-reader users at the top of each new step.
  useEffect(() => {
    if (mounted.current) heading.current?.focus();
    mounted.current = true;
  }, [step]);

  function go(next: number) {
    setStepState(next);
    onStepChange(next, false);
  }

  async function next() {
    if (await trigger(TEACH_STEPS[step]?.fields)) go(step + 1);
  }

  const submit = handleSubmit((input) =>
    apply.mutate(input, {
      onSuccess: () => {
        setSent(true);
        onStepChange(TEACH_STEPS.length, true);
      },
      onError: (error) => {
        applyFieldErrors(error, setError);
        const failed = Object.keys(
          (error as { fields?: Record<string, string> }).fields ?? {},
        ) as FormField[];
        const target = TEACH_STEPS.findIndex((s) => s.fields.some((f) => failed.includes(f)));
        if (target >= 0) go(target);
      },
    }),
  );

  function toggleTopic(topic: (typeof TEACH_TOPICS)[number]) {
    const current = topics as string[];
    const nextTopics = current.includes(topic)
      ? current.filter((t) => t !== topic)
      : [...current, topic];
    setValue('topics', nextTopics as FormInput['topics'], { shouldValidate: true });
  }

  if (sent) {
    return (
      <div className="py-6 text-center" role="status">
        <span className="mx-auto flex size-16 items-center justify-center rounded-pill bg-lime text-bg">
          <Check aria-hidden className="size-8" strokeWidth={3} />
        </span>
        <h2 className="mt-6 font-display text-3xl font-bold">Application sent</h2>
        <p className="mx-auto mt-3 max-w-sm text-textSoft">
          Thanks, {name.split(' ')[0]}. We read every application and reply within 5 working days.
          Check your inbox for a copy.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Button asChild>
            <Link href="/courses">Browse courses</Link>
          </Button>
          <Button asChild variant="secondary">
            <Link href="/academy">Back to the academy</Link>
          </Button>
        </div>
      </div>
    );
  }

  const bank = BANKS.find((b) => b.code === values.bankCode);
  const current = TEACH_STEPS[step];

  return (
    <form onSubmit={submit} noValidate>
      <p className="font-mono text-xs tracking-[0.14em] text-textMuted uppercase">
        Step {step + 1} of {TEACH_STEPS.length}
      </p>
      <h2
        ref={heading}
        tabIndex={-1}
        className="mt-2 font-display text-2xl font-semibold outline-none sm:text-3xl"
      >
        {current?.title}
      </h2>

      <div className="mt-6 space-y-5">
        {step === 0 && (
          <>
            <Field
              label="Headline"
              placeholder="Senior frontend engineer at a fintech"
              hint="One line that says what you do. Learners see this on your course."
              error={errors.headline?.message}
              {...register('headline')}
            />
            <Textarea
              label="About you"
              rows={5}
              placeholder="Your experience, what you have shipped, and why you like teaching."
              error={errors.bio?.message}
              {...register('bio')}
            />
            <Field
              label="Portfolio or GitHub link"
              type="url"
              inputMode="url"
              placeholder="https://github.com/you"
              error={errors.portfolioUrl?.message}
              {...register('portfolioUrl')}
            />
          </>
        )}

        {step === 1 && (
          <>
            <fieldset aria-describedby={errors.topics ? 'topics-error' : undefined}>
              <legend className="mb-2 text-sm font-medium text-textSoft">
                Topics you can teach
              </legend>
              <div className="flex flex-wrap gap-2">
                {TEACH_TOPICS.map((topic) => {
                  const on = (topics as string[]).includes(topic);
                  return (
                    <button
                      key={topic}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggleTopic(topic)}
                      className={cn(
                        'min-h-11 cursor-pointer rounded-pill border px-4 text-sm font-medium transition-colors focus-visible:ring-4 focus-visible:ring-violet/30',
                        on
                          ? 'border-violet bg-violet text-bg'
                          : 'border-lineStrong text-textSoft hover:border-violet',
                      )}
                    >
                      {topic}
                    </button>
                  );
                })}
              </div>
              {errors.topics && (
                <p id="topics-error" className="mt-2 text-sm text-danger">
                  {errors.topics.message}
                </p>
              )}
            </fieldset>
            <Textarea
              label="Your course idea"
              rows={5}
              placeholder="What would learners build? Who is it for, and how long would it run?"
              error={errors.courseIdea?.message}
              {...register('courseIdea')}
            />
            <Field
              label="Sample video link"
              type="url"
              inputMode="url"
              placeholder="https://youtube.com/watch?v=..."
              hint="A talk, a tutorial or a recording of you explaining something, 2 to 10 minutes."
              error={errors.sampleVideoUrl?.message}
              {...register('sampleVideoUrl')}
            />
          </>
        )}

        {step === 2 && (
          <>
            <Select label="Bank" error={errors.bankCode?.message} {...register('bankCode')}>
              <option value="">Choose your bank</option>
              {BANKS.map((b) => (
                <option key={b.code} value={b.code}>
                  {b.name}
                </option>
              ))}
            </Select>
            <Field
              label="Account number"
              inputMode="numeric"
              autoComplete="off"
              maxLength={10}
              placeholder="10 digits"
              error={errors.accountNumber?.message}
              {...register('accountNumber')}
            />
            <Field
              label="Name on the account"
              autoComplete="off"
              error={errors.accountName?.message}
              {...register('accountName')}
            />
            <p className="flex items-start gap-2 rounded-input border border-line bg-surface2 px-4 py-3 text-[13px] text-textMuted">
              <Lock aria-hidden className="mt-0.5 size-4 shrink-0 text-violet" />
              We keep only the last 4 digits and the account name. Before your first payout we
              confirm the full account with Paystack.
            </p>
            <div>
              <label className="flex min-h-11 cursor-pointer items-start gap-3 text-sm text-textSoft">
                <input
                  type="checkbox"
                  className="mt-0.5 size-[18px] shrink-0 accent-violet"
                  aria-invalid={errors.terms ? true : undefined}
                  {...register('terms')}
                />
                <span>
                  I agree to the{' '}
                  <Link href="/terms" className="font-semibold text-lime">
                    instructor terms
                  </Link>{' '}
                  and understand that NexaTech reviews every course before it is published.
                </span>
              </label>
              {errors.terms && <p className="mt-1.5 text-sm text-danger">{errors.terms.message}</p>}
            </div>
          </>
        )}

        {step === 3 && (
          <dl>
            <ReviewRow label="Headline" onEdit={() => go(0)}>
              {values.headline}
            </ReviewRow>
            <ReviewRow label="About you" onEdit={() => go(0)}>
              <span className="line-clamp-3">{values.bio}</span>
            </ReviewRow>
            <ReviewRow label="Portfolio" onEdit={() => go(0)}>
              {values.portfolioUrl}
            </ReviewRow>
            <ReviewRow label="Topics" onEdit={() => go(1)}>
              {topics.join(', ')}
            </ReviewRow>
            <ReviewRow label="Course idea" onEdit={() => go(1)}>
              <span className="line-clamp-3">{values.courseIdea}</span>
            </ReviewRow>
            <ReviewRow label="Sample video" onEdit={() => go(1)}>
              {values.sampleVideoUrl}
            </ReviewRow>
            <ReviewRow label="Payout account" onEdit={() => go(2)}>
              {bank?.name}, ending {(values.accountNumber ?? '').slice(-4)}
              <br />
              {values.accountName}
            </ReviewRow>
          </dl>
        )}

        {apply.isError && <Alert>{errorMessage(apply.error)}</Alert>}
      </div>

      <div className="mt-8 flex items-center justify-between gap-3 border-t border-line pt-6">
        {step > 0 ? (
          <Button type="button" variant="secondary" onClick={() => go(step - 1)}>
            <ArrowLeft aria-hidden className="size-4" /> Back
          </Button>
        ) : (
          <span />
        )}
        {step < TEACH_STEPS.length - 1 ? (
          <Button type="button" onClick={next}>
            Continue <ArrowRight aria-hidden className="size-4" />
          </Button>
        ) : (
          <Button type="submit" disabled={apply.isPending}>
            {apply.isPending ? 'Sending...' : 'Submit application'}
            {!apply.isPending && <Send aria-hidden className="size-4" />}
          </Button>
        )}
      </div>
    </form>
  );
}
