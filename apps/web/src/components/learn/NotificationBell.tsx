'use client';

import type { Dashboard } from '@nexatech/shared';
import { Bell } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

import { useReadNotifications } from '@/features/useLearning';

export function NotificationBell({ items }: { items: Dashboard['notifications'] }) {
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const read = useReadNotifications();
  const unread = seen ? 0 : items.filter((item) => !item.read).length;

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  function toggle() {
    if (!open && unread > 0) read.mutate(undefined, { onSuccess: () => setSeen(true) });
    setOpen(!open);
  }

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
        className="relative flex size-11 cursor-pointer items-center justify-center rounded-pill border border-lineStrong hover:border-violet"
      >
        <Bell aria-hidden className="size-[18px]" />
        {unread > 0 && <span className="absolute top-2 right-2.5 size-2 rounded-pill bg-lime" />}
      </button>
      {open && (
        <div className="absolute right-0 z-20 mt-2 w-72 rounded-card border border-line bg-surface p-2 shadow-2xl">
          {items.length === 0 ? (
            <p className="px-3 py-4 text-sm text-textMuted">Nothing new yet.</p>
          ) : (
            <ul>
              {items.map((item) => (
                <li key={item.id}>
                  <Link
                    href={item.link}
                    onClick={() => setOpen(false)}
                    className="block min-h-11 rounded-input px-3 py-2.5 text-sm hover:bg-surface3"
                  >
                    {item.title}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
