'use client';

import { updateProfileSchema } from '@nexatech/shared';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';

import { errorMessage } from '@/components/auth/formErrors';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { useUpdateProfile } from '@/features/useAccount';

export function ProfileForm({
  name,
  email,
  verified,
}: {
  name: string;
  email: string;
  verified: boolean;
}) {
  const [value, setValue] = useState(name);
  const [error, setError] = useState<string>();
  const update = useUpdateProfile();
  const router = useRouter();

  function save(event: FormEvent) {
    event.preventDefault();
    const parsed = updateProfileSchema.safeParse({ name: value });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message);
      return;
    }
    setError(undefined);
    update.mutate(parsed.data, {
      // The sidebar and greeting show the name too.
      onSuccess: () => router.refresh(),
      onError: (failure) => setError(errorMessage(failure)),
    });
  }

  return (
    <form onSubmit={save} noValidate className="space-y-4">
      <Field
        label="Full name"
        autoComplete="name"
        hint="This is the name printed on your certificates."
        value={value}
        onChange={(event) => {
          setValue(event.target.value);
          update.reset();
        }}
        error={error}
      />
      <div>
        <p className="mb-1.5 text-sm font-medium text-textSoft">Email address</p>
        <p className="flex flex-wrap items-center justify-between gap-2 rounded-input border border-line bg-bg px-4 py-2.5">
          <span className="min-w-0 break-all">{email}</span>
          <span
            className={
              verified
                ? 'rounded-pill bg-lime/15 px-2.5 py-1 text-xs font-semibold text-lime'
                : 'rounded-pill bg-warning/15 px-2.5 py-1 text-xs font-semibold text-warning'
            }
          >
            {verified ? 'Verified' : 'Not verified'}
          </span>
        </p>
      </div>
      {update.isSuccess && <Alert tone="success">Your profile has been saved.</Alert>}
      <Button type="submit" variant="academy" disabled={update.isPending || value.trim() === name}>
        {update.isPending ? 'Saving…' : 'Save changes'}
      </Button>
    </form>
  );
}
