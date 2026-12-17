import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import { requireSession } from '@/lib/session';

export const metadata: Metadata = { robots: { index: false } };

/** The lesson player takes the whole screen, so it does not use the dashboard sidebar. */
export default async function PlayerLayout({ children }: { children: ReactNode }) {
  await requireSession('/dashboard');
  return (
    <>
      <a
        href="#main"
        className="sr-only rounded-input bg-lime px-4 py-2 font-semibold text-bg focus:not-sr-only focus:absolute focus:z-50"
      >
        Skip to the lesson
      </a>
      {children}
    </>
  );
}
