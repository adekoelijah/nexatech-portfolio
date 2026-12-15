import type { ReactNode } from 'react';

import { Logo } from '@/components/shared/Logo';

import { Providers } from '../providers';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh md:grid-cols-2">
      <div className="flex flex-col justify-between gap-6 border-b border-violetLine bg-violetBg p-6 md:border-r md:border-b-0 md:p-12">
        <Logo variant="academy" />
        <div className="hidden md:block">
          <p className="font-display text-5xl leading-tight font-bold tracking-tight">
            Learn by building.
          </p>
          <p className="mt-4 max-w-md text-textSoft">
            Live classes and self-paced courses from instructors who ship real software.
          </p>
        </div>
        <p className="hidden text-sm text-textMuted md:block">NexaTech Institute</p>
      </div>
      <main className="flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-sm">
          <Providers>{children}</Providers>
        </div>
      </main>
    </div>
  );
}
