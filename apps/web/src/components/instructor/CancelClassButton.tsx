'use client';

import { useState } from 'react';

import { errorMessage } from '@/components/auth/formErrors';
import { useStudioAction } from '@/features/useStudio';

export function CancelClassButton({ id, title }: { id: string; title: string }) {
  const [confirming, setConfirming] = useState(false);
  const cancel = useStudioAction();

  return (
    <>
      <button
        type="button"
        disabled={cancel.isPending}
        onClick={() => {
          if (!confirming) return setConfirming(true);
          cancel.mutate({ path: `/sessions/${id}`, method: 'DELETE' });
        }}
        onBlur={() => setConfirming(false)}
        className="min-h-11 cursor-pointer text-sm font-semibold text-danger hover:opacity-80 disabled:opacity-50"
      >
        {confirming ? 'Confirm cancel' : 'Cancel'}
        <span className="sr-only"> {title}</span>
      </button>
      {cancel.isError && (
        <p role="alert" className="text-sm text-danger">
          {errorMessage(cancel.error)}
        </p>
      )}
    </>
  );
}
