import type { ReactNode } from 'react';

import { StepUpProvider } from '@/components/admin/StepUp';
import { AppSidebar } from '@/components/shared/AppSidebar';
import { requireAdmin } from '@/lib/admin';

export default async function ConsoleLayout({ children }: { children: ReactNode }) {
  const user = await requireAdmin();

  return (
    <StepUpProvider>
      <a
        href="#main"
        className="sr-only rounded-input bg-lime px-4 py-2 font-semibold text-bg focus:not-sr-only focus:absolute focus:z-50"
      >
        Skip to content
      </a>
      <div className="min-h-dvh lg:flex">
        <AppSidebar name={user.name} role={user.role} area="admin" />
        <main id="main" className="min-w-0 flex-1 px-5 py-8 md:px-8 lg:px-12 lg:py-9">
          <div className="mx-auto max-w-[1112px]">{children}</div>
        </main>
      </div>
    </StepUpProvider>
  );
}
