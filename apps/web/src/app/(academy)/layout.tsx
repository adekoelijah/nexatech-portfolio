import type { ReactNode } from 'react';

import { AcademyFooter } from '@/components/shared/AcademyFooter';
import { AcademyNav } from '@/components/shared/AcademyNav';

export default function AcademyLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <a
        href="#main"
        className="sr-only rounded-input bg-lime px-4 py-2 font-semibold text-bg focus:not-sr-only focus:absolute focus:z-50"
      >
        Skip to content
      </a>
      <AcademyNav />
      <main id="main">{children}</main>
      <AcademyFooter />
    </>
  );
}
