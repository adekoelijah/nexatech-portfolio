'use client';

import { totpCodeSchema } from '@nexatech/shared';
import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { createContext, useContext, useRef, useState, type FormEvent, type ReactNode } from 'react';
import type { z } from 'zod';

import { Modal } from '@/components/live/Modal';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { apiFetch, ApiRequestError } from '@/lib/api';

/** Resolves true once a fresh code is accepted, false if the admin backs out. */
const StepUpContext = createContext<() => Promise<boolean>>(async () => false);

export function StepUpProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const waiting = useRef<((confirmed: boolean) => void) | null>(null);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const finish = (confirmed: boolean) => {
    waiting.current?.(confirmed);
    waiting.current = null;
    setOpen(false);
    setCode('');
    setError(undefined);
  };
  const request = () =>
    new Promise<boolean>((resolve) => {
      waiting.current = resolve;
      setOpen(true);
    });

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!totpCodeSchema.safeParse({ code }).success) return setError('Enter the 6-digit code');
    setBusy(true);
    try {
      await apiFetch('/admin/security/step-up', { method: 'POST', body: { code } });
      finish(true);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Something went wrong');
    } finally {
      setBusy(false);
    }
  }

  return (
    <StepUpContext value={request}>
      {children}
      {open && (
        <Modal title="Confirm it is you" onClose={() => finish(false)}>
          <form onSubmit={submit} noValidate className="mt-3 space-y-4">
            <p className="text-sm text-textMuted">
              Enter a new code from your authenticator app. Each code works once, so wait for the
              next one if you have just used it.
            </p>
            <Field
              label="Sign-in code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={code}
              error={error}
              onChange={(e) => setCode(e.target.value.trim())}
            />
            <div className="flex justify-end gap-2.5">
              <Button variant="secondary" onClick={() => finish(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={busy}>
                Confirm
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </StepUpContext>
  );
}

interface Action<T> {
  path: string;
  method?: 'POST' | 'DELETE';
  body?: unknown;
  schema?: z.ZodType<T>;
}

/**
 * A change in the admin console. Asks for a fresh code when the API wants one, and reloads the
 * page data afterwards.
 */
export function useAdminAction<T = null>(onDone?: (data: T) => void) {
  const router = useRouter();
  const confirmIdentity = useContext(StepUpContext);
  return useMutation({
    mutationFn: async ({ path, method = 'POST', ...options }: Action<T>) => {
      const send = () => apiFetch<T>(`/admin${path}`, { method, ...options });
      try {
        return await send();
      } catch (error) {
        if (!(error instanceof ApiRequestError)) throw error;
        if (error.code === 'MFA_REQUIRED') router.push('/admin/verify');
        if (error.code !== 'STEP_UP_REQUIRED') throw error;
        if (!(await confirmIdentity())) throw new Error('Cancelled. Nothing was changed.');
        return send();
      }
    },
    onSuccess: (data) => {
      onDone?.(data);
      router.refresh();
    },
    // Someone else may have acted first, so show what is true now.
    onError: () => router.refresh(),
  });
}
