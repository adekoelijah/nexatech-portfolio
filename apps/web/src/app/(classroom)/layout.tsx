import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import { Providers } from '@/app/providers';

export const metadata: Metadata = { robots: { index: false } };

/** The classroom fills the screen, so it has none of the dashboard's navigation. */
export default function ClassroomLayout({ children }: { children: ReactNode }) {
  return (
    <Providers>
      <main id="main" className="min-h-dvh bg-bgDeep">
        {children}
      </main>
    </Providers>
  );
}
