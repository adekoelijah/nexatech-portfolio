'use client';

import type { NotificationPrefs } from '@nexatech/shared';
import { useState } from 'react';

import { errorMessage } from '@/components/auth/formErrors';
import { Alert } from '@/components/ui/Alert';
import { Switch } from '@/components/ui/Switch';
import { useUpdatePreferences } from '@/features/useAccount';

const OPTIONS: { key: keyof NotificationPrefs; label: string; hint: string }[] = [
  {
    key: 'courseUpdates',
    label: 'Course updates',
    hint: 'New lessons and changes to courses you are enrolled in.',
  },
  {
    key: 'liveClasses',
    label: 'Live class reminders',
    hint: 'A reminder before a class you have booked.',
  },
  {
    key: 'assignmentFeedback',
    label: 'Assignment feedback',
    hint: 'When an instructor reviews your work.',
  },
  {
    key: 'productNews',
    label: 'News and offers',
    hint: 'New courses, discounts and the occasional newsletter.',
  },
];

/** Every switch saves the moment it changes, and goes back if the server refuses. */
export function NotificationsForm({ initial }: { initial: NotificationPrefs }) {
  const [prefs, setPrefs] = useState(initial);
  const [saved, setSaved] = useState(false);
  const update = useUpdatePreferences();

  function toggle(key: keyof NotificationPrefs, value: boolean) {
    const previous = prefs[key];
    setPrefs((current) => ({ ...current, [key]: value }));
    setSaved(false);
    update.mutate(
      { notifications: { [key]: value } },
      {
        onSuccess: () => setSaved(true),
        onError: () => setPrefs((current) => ({ ...current, [key]: previous })),
      },
    );
  }

  return (
    <div>
      <ul className="divide-y divide-line">
        {OPTIONS.map((option) => (
          <li key={option.key}>
            <Switch
              label={option.label}
              hint={option.hint}
              checked={prefs[option.key]}
              onChange={(next) => toggle(option.key, next)}
            />
          </li>
        ))}
      </ul>
      <div className="mt-3 min-h-6 text-sm" aria-live="polite">
        {update.isError ? (
          <Alert>{errorMessage(update.error)}</Alert>
        ) : (
          saved && <span className="text-lime">Saved</span>
        )}
      </div>
      <p className="mt-2 text-[13px] text-textMuted">
        Account and security emails, such as password changes, are always sent.
      </p>
    </div>
  );
}
