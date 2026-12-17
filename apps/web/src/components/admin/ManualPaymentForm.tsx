'use client';

import { manualPaymentSchema } from '@nexatech/shared';
import { useState, type FormEvent } from 'react';

import { Modal } from '@/components/live/Modal';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Select } from '@/components/ui/Select';
import { ApiRequestError } from '@/lib/api';
import { fieldErrors, naira } from '@/lib/forms';

import { useAdminAction } from './StepUp';

interface Course {
  id: string;
  title: string;
  priceNgn: number;
}

export function ManualPaymentForm({ courses }: { courses: Course[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        + Record bank transfer
      </Button>
      {open && <TransferDialog courses={courses} onClose={() => setOpen(false)} />}
    </>
  );
}

function TransferDialog({ courses, onClose }: { courses: Course[]; onClose: () => void }) {
  const [values, setValues] = useState({
    email: '',
    courseId: courses[0]?.id ?? '',
    amount: '',
    bankReference: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const action = useAdminAction(onClose);
  const course = courses.find((c) => c.id === values.courseId);
  const serverErrors = action.error instanceof ApiRequestError ? action.error.fields : undefined;
  const error = (name: string) => errors[name] ?? serverErrors?.[name];
  const set = (name: keyof typeof values) => (e: { target: { value: string } }) =>
    setValues({ ...values, [name]: e.target.value });

  function submit(event: FormEvent) {
    event.preventDefault();
    const parsed = manualPaymentSchema.safeParse({
      email: values.email,
      courseId: values.courseId,
      amountNgn: Number(values.amount),
      bankReference: values.bankReference,
    });
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});
    action.mutate({ path: '/payments/manual', body: parsed.data });
  }

  return (
    <Modal title="Record a bank transfer" onClose={onClose}>
      {courses.length === 0 ? (
        <p className="mt-3 text-sm text-textMuted">There are no published paid courses yet.</p>
      ) : (
        <form onSubmit={submit} noValidate className="mt-3 space-y-3.5">
          <p className="text-sm text-textMuted">
            Only record money you can see on your bank statement. The learner is enrolled at once.
          </p>
          <Field
            label="Learner’s email"
            type="email"
            autoComplete="off"
            value={values.email}
            error={error('email')}
            onChange={set('email')}
          />
          <Select
            label="Course"
            value={values.courseId}
            error={error('courseId')}
            onChange={set('courseId')}
          >
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </Select>
          <Field
            label="Amount received (₦)"
            inputMode="numeric"
            autoComplete="off"
            hint={course && `The price is ${naira(course.priceNgn)}`}
            value={values.amount}
            error={error('amountNgn')}
            onChange={set('amount')}
          />
          <Field
            label="Bank reference"
            autoComplete="off"
            value={values.bankReference}
            error={error('bankReference')}
            onChange={set('bankReference')}
          />
          {action.error && !serverErrors && (
            <p role="alert" className="text-sm text-danger">
              {action.error.message}
            </p>
          )}
          <div className="flex justify-end gap-2.5">
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={action.isPending}>
              Record payment
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
