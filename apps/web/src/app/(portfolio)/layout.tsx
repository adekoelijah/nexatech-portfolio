import type { ReactNode } from 'react';

import { Footer } from '@/components/shared/Footer';
import { SiteNav } from '@/components/shared/SiteNav';

export default function PortfolioLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <a
        href="#main"
        className="sr-only rounded-input bg-lime px-4 py-2 font-semibold text-bg focus:not-sr-only focus:absolute focus:z-50"
      >
        Skip to content
      </a>
      <SiteNav />
      <main id="main">{children}</main>
      <Footer />
    </>
  );
}
