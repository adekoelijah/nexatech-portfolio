'use client';

import { reasonSchema } from '@nexatech/shared';
import { useState, type ChangeEvent, type FormEvent } from 'react';

import { Modal } from '@/components/live/Modal';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Select';

/** A destructive action: says what will happen and records why. */
export function ReasonDialog({
  title,
  description,
  label,
  confirm,
  busy,
  error,
  onConfirm,
  onClose,
}: {
  title: string;
  description: string;
  label: string;
  confirm: string;
  busy: boolean;
  error?: string;
  onConfirm: (reason: string) => void;
  onClose: () => void;
}) {
  const [reason, setReason] = useState('');
  const [invalid, setInvalid] = useState<string>();

  function submit(event: FormEvent) {
    event.preventDefault();
    const parsed = reasonSchema.safeParse({ reason });
    if (!parsed.success) return setInvalid(parsed.error.issues[0]?.message);
    setInvalid(undefined);
    onConfirm(parsed.data.reason);
  }

  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={submit} noValidate className="mt-3 space-y-4">
        <p className="text-sm text-textMuted">{description}</p>
        <Textarea
          label={label}
          className="min-h-24"
          maxLength={500}
          value={reason}
          error={invalid}
          onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setReason(e.target.value)}
        />
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2.5">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={busy}>
            {confirm}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
