'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  CONTACT_BUDGETS,
  CONTACT_KIND_LABELS,
  CONTACT_KINDS,
  contactSchema,
  type ContactInput,
} from '@nexatech/shared';
import { ArrowRight, Check } from 'lucide-react';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';

import { applyFieldErrors, errorMessage } from '@/components/auth/formErrors';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Select, Textarea } from '@/components/ui/Select';
import { apiFetch } from '@/lib/api';
import { cn } from '@/lib/utils';

export function ContactForm({ initialKind }: { initialKind?: ContactInput['kind'] }) {
  const [sent, setSent] = useState(false);
  const [failure, setFailure] = useState<unknown>(null);
  const { register, handleSubmit, setValue, setError, reset, control, formState } =
    useForm<ContactInput>({
      resolver: zodResolver(contactSchema),
      defaultValues: { kind: initialKind ?? 'WEB_APP', name: '', email: '', message: '' },
    });
  const kind = useWatch({ control, name: 'kind' });
  const { errors, isSubmitting } = formState;

  const onSubmit = handleSubmit(async (values) => {
    setFailure(null);
    try {
      await apiFetch('/contact', { method: 'POST', body: values });
      setSent(true);
    } catch (error) {
      setFailure(error);
      applyFieldErrors(error, setError);
    }
  });

  if (sent) {
    return (
      <div role="status" className="py-10 text-center">
        <span className="mx-auto flex size-16 items-center justify-center rounded-pill bg-lime text-bg">
          <Check aria-hidden className="size-8" />
        </span>
        <h2 className="mt-6 text-3xl font-bold">Message sent</h2>
        <p className="mx-auto mt-3 max-w-sm text-textMuted">
          Thanks for writing. I&apos;ll reply to the email address you gave.
        </p>
        <Button
          variant="secondary"
          className="mt-6"
          onClick={() => {
            reset();
            setSent(false);
          }}
        >
          Send another
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <h2 className="text-3xl font-bold">Start a project</h2>
      {failure !== null && <Alert>{errorMessage(failure)}</Alert>}

      <fieldset>
        <legend className="mb-2 text-sm font-medium text-textSoft">What do you need?</legend>
        <div className="flex flex-wrap gap-2">
          {CONTACT_KINDS.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={kind === option}
              onClick={() => setValue('kind', option, { shouldValidate: true })}
              className={cn(
                'min-h-11 cursor-pointer rounded-pill border px-4 text-sm',
                kind === option
                  ? 'border-lime bg-lime/15 font-semibold text-lime'
                  : 'border-lineStrong text-textSoft hover:border-text',
              )}
            >
              {CONTACT_KIND_LABELS[option]}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Your name"
          placeholder="Ada Okafor"
          className="min-h-14"
          autoComplete="name"
          error={errors.name?.message}
          {...register('name')}
        />
        <Field
          label="Email"
          type="email"
          placeholder="ada@company.com"
          className="min-h-14"
          autoComplete="email"
          error={errors.email?.message}
          {...register('email')}
        />
      </div>

      <Select label="Budget" defaultValue="" error={errors.budget?.message} {...register('budget')}>
        <option value="" disabled>
          Choose a range
        </option>
        {CONTACT_BUDGETS.map((budget) => (
          <option key={budget}>{budget}</option>
        ))}
      </Select>

      <Textarea
        label="Tell me about it"
        placeholder="What are you building, who is it for, and when do you need it?"
        error={errors.message?.message}
        {...register('message')}
      />

      {/* Honeypot: hidden from people and from assistive tech; bots fill it in. */}
      <div aria-hidden className="absolute -left-[9999px]">
        <label>
          Company
          <input type="text" tabIndex={-1} autoComplete="off" {...register('company')} />
        </label>
      </div>

      <Button type="submit" disabled={isSubmitting} className="min-h-12 px-7">
        {isSubmitting ? 'Sending…' : 'Send message'}
        {!isSubmitting && <ArrowRight aria-hidden className="size-4" />}
      </Button>
    </form>
  );
}
