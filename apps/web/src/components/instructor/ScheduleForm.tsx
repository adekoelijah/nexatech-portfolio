'use client';

import { createdSchema, scheduleSessionSchema, type StudioCourseRow } from '@nexatech/shared';
import { useState, type FormEvent } from 'react';

import { errorMessage } from '@/components/auth/formErrors';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Select } from '@/components/ui/Select';
import { useStudioAction } from '@/features/useStudio';
import { ApiRequestError } from '@/lib/api';
import { fieldErrors, fromWatInput } from '@/lib/forms';

export function ScheduleForm({ courses }: { courses: StudioCourseRow[] }) {
  const [values, setValues] = useState({
    courseId: courses[0]?.id ?? '',
    title: '',
    startsAt: '',
    durationMin: '60',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const schedule = useStudioAction<{ id: string }>();

  const bind = (key: keyof typeof values) => ({
    value: values[key],
    error: errors[key],
    onChange: (event: { target: { value: string } }) => {
      setValues((current) => ({ ...current, [key]: event.target.value }));
      schedule.reset();
    },
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    const parsed = scheduleSessionSchema.safeParse({
      ...values,
      startsAt: fromWatInput(values.startsAt),
      durationMin: Number(values.durationMin),
    });
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});
    schedule.mutate(
      { path: '/sessions', method: 'POST', body: parsed.data, schema: createdSchema },
      {
        onSuccess: () => setValues((current) => ({ ...current, title: '', startsAt: '' })),
        onError: (error) => {
          if (error instanceof ApiRequestError && error.fields) setErrors(error.fields);
        },
      },
    );
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <Select label="Course" {...bind('courseId')}>
        {courses.map((course) => (
          <option key={course.id} value={course.id}>
            {course.title}
          </option>
        ))}
      </Select>
      <Field label="Class title" {...bind('title')} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Date and time (WAT)" type="datetime-local" {...bind('startsAt')} />
        <Select label="Length" {...bind('durationMin')}>
          {[30, 45, 60, 90, 120, 180].map((minutes) => (
            <option key={minutes} value={minutes}>
              {minutes} minutes
            </option>
          ))}
        </Select>
      </div>
      {schedule.isError && <Alert>{errorMessage(schedule.error)}</Alert>}
      {schedule.isSuccess && (
        <Alert tone="success">Class scheduled. Enrolled learners have been notified.</Alert>
      )}
      <Button type="submit" variant="academy" disabled={schedule.isPending}>
        {schedule.isPending ? 'Scheduling…' : 'Schedule class'}
      </Button>
    </form>
  );
}
