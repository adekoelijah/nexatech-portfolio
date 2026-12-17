import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import { Providers } from '@/app/providers';
import { AppSidebar } from '@/components/shared/AppSidebar';
import { requireSession } from '@/lib/session';

export const metadata: Metadata = { robots: { index: false } };

export default async function LearnLayout({ children }: { children: ReactNode }) {
  const user = await requireSession('/dashboard');
  return (
    <Providers>
      <a
        href="#main"
        className="sr-only rounded-input bg-lime px-4 py-2 font-semibold text-bg focus:not-sr-only focus:absolute focus:z-50"
      >
        Skip to content
      </a>
      <div className="min-h-dvh lg:flex">
        <AppSidebar name={user.name} role={user.role} />
        <main id="main" className="min-w-0 flex-1 px-5 py-8 md:px-8 lg:px-12 lg:py-9">
          <div className="mx-auto max-w-[1120px]">{children}</div>
        </main>
      </div>
    </Providers>
  );
}
