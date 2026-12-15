import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';

import { ProjectExplorer, ProjectGrid } from '@/components/portfolio/ProjectExplorer';
import { Button } from '@/components/ui/Button';

export const metadata: Metadata = {
  title: 'Work',
  description: 'Products I have designed, built and shipped, each with a case study.',
};

export default function ProjectsPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-16">
      <p className="text-xs font-bold tracking-widest text-lime uppercase">Portfolio</p>
      <h1 className="mt-3 text-6xl font-bold md:text-7xl">Work</h1>
      <p className="mt-4 max-w-xl text-lg text-textSoft">
        Products I&apos;ve designed, built and shipped. Each case study shows the problem, the
        architecture and what I took from it.
      </p>

      {/* The fallback is the unfiltered grid, so every project is in the server HTML. */}
      <Suspense fallback={<ProjectGrid />}>
        <ProjectExplorer />
      </Suspense>

      <div className="mt-12 flex flex-col gap-5 rounded-card border border-dashed border-lineStrong p-8 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-2xl font-bold">Want to learn how these were built?</h2>
          <p className="mt-2 text-textMuted">
            Every project here becomes a lesson at NexaTech Institute.
          </p>
        </div>
        <Button asChild variant="academy" className="shrink-0">
          <Link href="/#academy">Browse courses</Link>
        </Button>
      </div>
    </div>
  );
}
