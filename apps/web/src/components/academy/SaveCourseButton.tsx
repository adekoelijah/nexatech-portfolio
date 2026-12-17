'use client';

import { Check } from 'lucide-react';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/Button';

const KEY = 'nexatech:saved-courses';

function read(): string[] {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

/** Remembers a course on this device only; there are no accounts for it yet. */
export function SaveCourseButton({ slug }: { slug: string }) {
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    // Storage only exists in the browser, so it is read after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSaved(read().includes(slug));
  }, [slug]);

  function toggle() {
    const current = read();
    const next = saved ? current.filter((s) => s !== slug) : [...current, slug];
    try {
      window.localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* storage blocked: keep the visual state for this visit */
    }
    setSaved(!saved);
  }

  return (
    <Button type="button" variant="secondary" block aria-pressed={saved} onClick={toggle}>
      {saved ? (
        <>
          <Check aria-hidden className="size-4" /> Saved
        </>
      ) : (
        'Save for later'
      )}
    </Button>
  );
}
