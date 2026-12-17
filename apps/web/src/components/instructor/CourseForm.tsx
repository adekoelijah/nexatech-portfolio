'use client';

import {
  COURSE_FORMATS,
  COURSE_LEVELS,
  courseDetailsSchema,
  createdSchema,
  type CourseDetailsInput,
  type TrackOption,
} from '@nexatech/shared';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';

import { errorMessage } from '@/components/auth/formErrors';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Select, Textarea } from '@/components/ui/Select';
import { useStudioAction } from '@/features/useStudio';
import { ApiRequestError } from '@/lib/api';
import { fieldErrors } from '@/lib/forms';

const FORMAT_NAMES = { LIVE_COHORT: 'Live cohort', SELF_PACED: 'Self-paced' };
const name = (value: string) => value.charAt(0) + value.slice(1).toLowerCase();

/** Creates a draft, or edits the details of an existing course. */
export function CourseForm({
  tracks,
  course,
  locked = false,
  priceLocked = false,
}: {
  tracks: TrackOption[];
  course?: CourseDetailsInput & { id: string };
  locked?: boolean;
  priceLocked?: boolean;
}) {
  const [values, setValues] = useState({
    title: course?.title ?? '',
    summary: course?.summary ?? '',
    description: course?.description ?? '',
    trackId: course?.trackId ?? tracks[0]?.id ?? '',
    level: course?.level ?? 'BEGINNER',
    format: course?.format ?? 'SELF_PACED',
    priceNgn: String(course?.priceNgn ?? 0),
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const save = useStudioAction<{ id: string }>();
  const router = useRouter();

  const bind = (key: keyof typeof values) => ({
    value: values[key],
    error: errors[key],
    disabled: locked,
    onChange: (event: { target: { value: string } }) => {
      setValues((current) => ({ ...current, [key]: event.target.value }));
      save.reset();
    },
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    const parsed = courseDetailsSchema.safeParse({
      ...values,
      priceNgn: values.priceNgn.trim() === '' ? undefined : Number(values.priceNgn),
    });
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});
    const request = course
      ? { path: `/courses/${course.id}`, method: 'PATCH' as const, body: parsed.data }
      : { path: '/courses', method: 'POST' as const, body: parsed.data, schema: createdSchema };
    save.mutate(request, {
      onSuccess: (created) => {
        if (!course) router.push(`/instructor/courses/${created.id}`);
      },
      onError: (error) => {
        if (error instanceof ApiRequestError && error.fields) setErrors(error.fields);
      },
    });
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <Field label="Course title" {...bind('title')} />
      <Field label="One-line summary" hint="Shown on the course card." {...bind('summary')} />
      <Textarea label="Description" {...bind('description')} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Select label="Track" {...bind('trackId')}>
          {tracks.map((track) => (
            <option key={track.id} value={track.id}>
              {track.name}
            </option>
          ))}
        </Select>
        <Select label="Level" {...bind('level')}>
          {COURSE_LEVELS.map((level) => (
            <option key={level} value={level}>
              {name(level)}
            </option>
          ))}
        </Select>
        <Select label="Format" {...bind('format')}>
          {COURSE_FORMATS.map((format) => (
            <option key={format} value={format}>
              {FORMAT_NAMES[format]}
            </option>
          ))}
        </Select>
        <Field
          label="Price (₦)"
          type="number"
          inputMode="numeric"
          min={0}
          hint={priceLocked ? 'Fixed once the course is live.' : 'Use 0 for a free course.'}
          {...bind('priceNgn')}
          disabled={locked || priceLocked}
        />
      </div>
      {save.isError && <Alert>{errorMessage(save.error)}</Alert>}
      {save.isSuccess && course && <Alert tone="success">Course details saved.</Alert>}
      <Button type="submit" variant="academy" disabled={locked || save.isPending}>
        {save.isPending ? 'Saving…' : course ? 'Save details' : 'Create draft'}
      </Button>
    </form>
  );
}
