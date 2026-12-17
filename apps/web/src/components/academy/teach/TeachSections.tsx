import { ArrowRight, Check } from 'lucide-react';
import Link from 'next/link';

import { FaqAccordion } from '@/components/academy/FaqAccordion';
import { TEACH_FAQ, TEACH_LOOKING_FOR, TEACH_PERKS, TEACH_PROCESS } from '@/lib/teach';

function Heading({ id, eyebrow, children }: { id: string; eyebrow: string; children: string }) {
  return (
    <>
      <p className="font-mono text-xs font-medium tracking-[0.14em] text-violet uppercase">
        {eyebrow}
      </p>
      <h2 id={id} className="mt-3 max-w-2xl font-display text-3xl font-bold sm:text-4xl">
        {children}
      </h2>
    </>
  );
}

export function TeachPerks() {
  return (
    <section aria-labelledby="why" className="border-t border-line bg-surface2">
      <div className="mx-auto max-w-[1240px] px-5 py-16 md:px-6 md:py-24">
        <Heading id="why" eyebrow="Why teach here">
          Less admin. More time with learners.
        </Heading>
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {TEACH_PERKS.map(({ icon: Icon, title, body }) => (
            <li
              key={title}
              className="rounded-card border border-line bg-surface p-6 transition-[transform,border-color] duration-200 hover:-translate-y-1 hover:border-violet/50 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
            >
              <span className="flex size-11 items-center justify-center rounded-tile bg-violetSurface text-violet">
                <Icon aria-hidden className="size-5" />
              </span>
              <h3 className="mt-5 font-display text-lg font-semibold">{title}</h3>
              <p className="mt-2 text-sm text-textMuted">{body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function TeachProcess() {
  return (
    <section
      aria-labelledby="process"
      className="mx-auto max-w-[1240px] px-5 py-16 md:px-6 md:py-24"
    >
      <div className="grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
        <div>
          <Heading id="process" eyebrow="How it works">
            From application to your first class.
          </Heading>
          <h3 className="mt-10 font-display text-lg font-semibold">What we look for</h3>
          <ul className="mt-4 space-y-3">
            {TEACH_LOOKING_FOR.map((line) => (
              <li key={line} className="flex gap-3 text-textSoft">
                <Check aria-hidden className="mt-1 size-4 shrink-0 text-lime" />
                {line}
              </li>
            ))}
          </ul>
        </div>

        <ol className="space-y-4">
          {TEACH_PROCESS.map((step, i) => (
            <li
              key={step.title}
              className="flex gap-5 rounded-card border border-line bg-surface p-6"
            >
              <span
                aria-hidden
                className="flex size-11 shrink-0 items-center justify-center rounded-pill bg-violetSurface font-mono text-sm font-medium text-violet"
              >
                {String(i + 1).padStart(2, '0')}
              </span>
              <div>
                <h3 className="font-display text-xl font-semibold">{step.title}</h3>
                <p className="mt-1.5 text-textMuted">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function TeachFaq() {
  return (
    <section
      id="faq"
      aria-labelledby="faq-title"
      className="mx-auto max-w-[820px] scroll-mt-8 px-5 pb-16 md:px-6 md:pb-24"
    >
      <Heading id="faq-title" eyebrow="Questions">
        Before you apply.
      </Heading>
      <div className="mt-8">
        <FaqAccordion items={TEACH_FAQ.map((item) => ({ ...item }))} />
      </div>
    </section>
  );
}

export function TeachCta() {
  return (
    <section className="mx-auto max-w-[1240px] px-5 pb-16 md:px-6 md:pb-24">
      <div className="flex flex-col items-start justify-between gap-8 rounded-band bg-violet p-8 text-bg sm:p-12 lg:flex-row lg:items-center lg:p-16">
        <div>
          <h2 className="max-w-xl font-display text-3xl leading-[1.05] font-bold sm:text-5xl">
            Your next cohort starts with one application.
          </h2>
          <p className="mt-4 max-w-lg text-bg/80">
            It takes about ten minutes. You can edit every answer before you send it.
          </p>
        </div>
        <Link
          href="#apply"
          className="inline-flex min-h-13 shrink-0 items-center gap-2 rounded-pill bg-bg px-7 font-semibold text-text transition-opacity hover:opacity-90 focus-visible:ring-4 focus-visible:ring-bg/40"
        >
          Apply to teach <ArrowRight aria-hidden className="size-4" />
        </Link>
      </div>
    </section>
  );
}
