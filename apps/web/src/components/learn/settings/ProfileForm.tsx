'use client';

import { updateProfileSchema, type Account } from '@nexatech/shared';
import { useRouter } from 'next/navigation';
import { useState, type ChangeEvent, type FormEvent } from 'react';

import { errorMessage } from '@/components/auth/formErrors';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Select, Textarea } from '@/components/ui/Select';
import { useUpdateProfile } from '@/features/useAccount';
import { ApiRequestError } from '@/lib/api';

import { TIMEZONES } from './timezones';

type Saved = Pick<Account, 'name' | 'headline' | 'bio' | 'timezone'>;
type Errors = Partial<Record<keyof Saved, string>> & { form?: string };

export function ProfileForm({ saved }: { saved: Saved }) {
  const [values, setValues] = useState<Saved>(saved);
  // The last values the server accepted, so "unchanged" follows what was really saved.
  const [baseline, setBaseline] = useState<Saved>(saved);
  const [extraZone, setExtraZone] = useState<string>();
  const [errors, setErrors] = useState<Errors>({});
  const update = useUpdateProfile();
  const router = useRouter();

  const dirty = (Object.keys(values) as (keyof Saved)[]).some(
    (key) => values[key].trim() !== baseline[key],
  );
  const zones = [...TIMEZONES, ...[baseline.timezone, extraZone].filter(Boolean)].filter(
    (zone, index, all) => zone && all.indexOf(zone) === index,
  ) as string[];

  const set = (key: keyof Saved, value: string) => {
    setValues((current) => ({ ...current, [key]: value }));
    update.reset();
  };

  function detectZone() {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (!zone) return;
    setExtraZone(zone);
    set('timezone', zone);
  }

  function save(event: FormEvent) {
    event.preventDefault();
    const parsed = updateProfileSchema.safeParse(values);
    if (!parsed.success) {
      const next: Errors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof Saved;
        next[key] ??= issue.message;
      }
      setErrors(next);
      return;
    }
    setErrors({});
    update.mutate(parsed.data, {
      onSuccess: () => {
        setBaseline({
          name: parsed.data.name,
          headline: parsed.data.headline ?? '',
          bio: parsed.data.bio ?? '',
          timezone: parsed.data.timezone ?? '',
        });
        // The sidebar and greeting show the name too.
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
    <form onSubmit={save} noValidate className="space-y-5">
      <Field
        label="Full name"
        autoComplete="name"
        hint="This is the name printed on your certificates."
        value={values.name}
        onChange={(event) => set('name', event.target.value)}
        error={errors.name}
      />
      <Field
        label="Headline"
        autoComplete="organization-title"
        placeholder="Frontend developer in Lagos"
        hint="A short line instructors see beside your name. Optional."
        value={values.headline}
        onChange={(event) => set('headline', event.target.value)}
        error={errors.headline}
      />
      <div>
        <Textarea
          label="About you"
          rows={4}
          maxLength={300}
          className="min-h-28 bg-surface"
          placeholder="What are you learning, and what do you want to build?"
          value={values.bio}
          onChange={(event: ChangeEvent<HTMLTextAreaElement>) => set('bio', event.target.value)}
          error={errors.bio}
        />
        <p className="mt-1 text-right text-xs text-textMuted" aria-live="off">
          {values.bio.length}/300
        </p>
      </div>
      <div className="space-y-2">
        <Select
          label="Time zone"
          className="bg-surface"
          value={values.timezone}
          onChange={(event: ChangeEvent<HTMLSelectElement>) => set('timezone', event.target.value)}
          error={errors.timezone}
        >
          <option value="">Not set</option>
          {zones.map((zone) => (
            <option key={zone} value={zone}>
              {zone.replace(/_/g, ' ')}
            </option>
          ))}
        </Select>
        <button
          type="button"
          onClick={detectZone}
          className="min-h-11 cursor-pointer text-sm font-semibold text-violet hover:opacity-80"
        >
          Use my current time zone
        </button>
        <p className="text-[13px] text-textMuted">Live class times are shown in this zone.</p>
      </div>
      {errors.form && <Alert>{errors.form}</Alert>}
      {update.isSuccess && <Alert tone="success">Your profile has been saved.</Alert>}
      <Button type="submit" variant="academy" disabled={update.isPending || !dirty}>
        {update.isPending ? 'Saving…' : 'Save changes'}
      </Button>
    </form>
  );
}
