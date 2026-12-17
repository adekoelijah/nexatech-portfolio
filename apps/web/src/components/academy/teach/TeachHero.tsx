import { ArrowRight, CheckCircle2, Video } from 'lucide-react';
import Link from 'next/link';

import { Button } from '@/components/ui/Button';
import { TEACH_FACTS } from '@/lib/teach';

/** A drawn stand-in for the instructor dashboard. Decorative, so it is hidden from assistive tech. */
function DashboardPreview() {
  return (
    <div aria-hidden className="relative">
      <div className="absolute -inset-6 rounded-full bg-violet/20 blur-3xl" />
      <div className="relative space-y-3 rounded-panel border border-violetLine bg-violetSurface p-5 shadow-2xl">
        <div className="flex items-center gap-3 rounded-card bg-violet p-4 text-bg">
          <span className="flex size-11 items-center justify-center rounded-tile bg-bg/15">
            <Video className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold">Live class · starts in 25 min</p>
            <p className="truncate font-display text-lg font-bold">State, hooks and forms</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-card border border-violetLine bg-violetBg p-4">
            <p className="text-xs text-violetBody">Learners in this cohort</p>
            <p className="mt-2 font-display text-3xl font-bold">18</p>
          </div>
          <div className="rounded-card border border-violetLine bg-violetBg p-4">
            <p className="text-xs text-violetBody">Projects to review</p>
            <p className="mt-2 font-display text-3xl font-bold">3</p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-card border border-violetLine bg-violetBg p-4">
          <CheckCircle2 className="size-5 shrink-0 text-lime" />
          <p className="text-sm text-violetBody">
            <span className="font-semibold text-text">Payout sent.</span> Your share of this
            week&apos;s enrolments is on its way.
          </p>
        </div>
        <p className="text-center text-[11px] text-violetBody">Sample data, for illustration</p>
      </div>
    </div>
  );
}

export function TeachHero() {
  return (
    <section className="overflow-hidden border-b border-violetLine bg-violetBg">
      <div className="mx-auto grid max-w-[1240px] items-center gap-12 px-5 py-14 md:px-6 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:gap-16 lg:py-24">
        <div>
          <p className="font-mono text-xs font-medium tracking-[0.14em] text-violet uppercase">
            Teach on NexaTech
          </p>
          <h1 className="mt-4 font-display text-[clamp(2.5rem,6vw,4.5rem)] leading-[1.02] font-bold tracking-tight">
            Teach what you know. <span className="text-violet">Get paid</span> for it.
          </h1>
          <p className="mt-6 max-w-xl text-lg text-violetBody">
            Run live, in-app classes for learners who want to build real projects. We handle the
            classroom, payments and certificates. You bring the craft.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button asChild variant="academy" className="min-h-13 px-7">
              <Link href="#apply">
                Apply to teach <ArrowRight aria-hidden className="size-4" />
              </Link>
            </Button>
            <Button asChild variant="secondary" className="min-h-13 px-7">
              <Link href="#faq">Read the questions first</Link>
            </Button>
          </div>

          <dl className="mt-12 grid gap-6 border-t border-violetLine pt-8 sm:grid-cols-3">
            {TEACH_FACTS.map((fact) => (
              <div key={fact.value}>
                <dt className="font-display text-3xl font-bold">{fact.value}</dt>
                <dd className="mt-1 text-sm text-violetBody">{fact.label}</dd>
              </div>
            ))}
          </dl>
        </div>

        <DashboardPreview />
      </div>
    </section>
  );
}
