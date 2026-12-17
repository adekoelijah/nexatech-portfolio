import type { ReactNode } from 'react';

import { Logo } from '@/components/shared/Logo';

/** The two-panel layout for every account page: a violet brand panel and the form beside it. */
export function AuthShell({ panel, children }: { panel?: ReactNode; children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <aside className="flex flex-col justify-between gap-10 border-b border-violetLine bg-violetBg px-6 py-5 lg:border-r lg:border-b-0 lg:p-12">
        <Logo variant="academy" />
        <div className="hidden lg:block">
          {panel ?? (
            <>
              <p className="max-w-md font-display text-5xl leading-[1.05] font-bold tracking-tight">
                Learn by building.
              </p>
              <p className="mt-5 max-w-md text-lg text-violetBody">
                Live classes and self-paced courses from instructors who ship real software.
              </p>
            </>
          )}
        </div>
        <p className="hidden text-sm text-violetBody lg:block">
          © {new Date().getFullYear()} NexaTech Institute
        </p>
      </aside>
      <main id="main" className="flex items-center justify-center px-4 py-10 sm:px-8 lg:py-16">
        <div className="w-full max-w-[440px]">{children}</div>
      </main>
    </div>
  );
}
