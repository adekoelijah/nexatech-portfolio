import {
  ArrowRight,
  Check,
  Braces,
  Cloud,
  Code,
  Database,
  Palette,
  Search,
  Smartphone,
} from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';

import { CourseCard } from '@/components/academy/CourseCard';
import { FaqAccordion } from '@/components/academy/FaqAccordion';
import { LivePreview } from '@/components/academy/LivePreview';
import { Button } from '@/components/ui/Button';
import { FAQ, POPULAR, STEPS, TRACKS, academyCourses, courseCount } from '@/lib/academy';

export const metadata: Metadata = {
  title: 'Academy',
  description:
    'Live cohorts and self-paced courses. Learn inside the app, ship projects for your portfolio and earn a certificate employers can verify.',
  alternates: { canonical: '/academy' },
};

const ICONS = { Code, Braces, Palette, Database, Smartphone, Cloud };

const faqJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQ.map((item) => ({
    '@type': 'Question',
    name: item.question,
    acceptedAnswer: { '@type': 'Answer', text: item.answer },
  })),
};

const featuredCourses = academyCourses.filter((course) => course.featured);

export default function AcademyPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, '\\u003c') }}
      />

      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_20%_0%,rgb(139_124_255/0.18),transparent),radial-gradient(40%_40%_at_90%_30%,rgb(198_244_50/0.07),transparent)]"
        />
        <div className="mx-auto grid max-w-[1240px] items-center gap-14 px-4 pt-16 pb-16 lg:grid-cols-[1.05fr_0.95fr] lg:pt-24">
          <div>
            <p className="inline-flex items-center gap-2 rounded-pill border border-violetLine bg-violetSurface px-3.5 py-1.5 text-sm font-medium text-violet">
              <span aria-hidden className="size-1.5 rounded-pill bg-violet" />
              Live cohorts and self-paced courses
            </p>
            <h1 className="mt-6 text-4xl leading-[1.05] font-bold sm:text-5xl lg:text-6xl">
              Learn tech skills by building{' '}
              <span className="bg-gradient-to-r from-violet to-[#b9afff] bg-clip-text text-transparent">
                real products.
              </span>
            </h1>
            <p className="mt-6 max-w-xl text-lg text-textSoft">
              Join live classes inside the app, ship projects for your portfolio, and earn a
              certificate employers can verify.
            </p>

            <form
              action="/courses"
              role="search"
              className="mt-9 flex max-w-xl items-center gap-2 rounded-pill border border-lineStrong bg-surface p-1.5 pl-5 shadow-[0_10px_40px_-15px_rgb(0_0_0/0.6)] transition-colors focus-within:border-violet focus-within:ring-4 focus-within:ring-violet/20"
            >
              <Search aria-hidden className="size-5 shrink-0 text-textMuted" />
              <label htmlFor="academy-search" className="sr-only">
                What do you want to learn?
              </label>
              <input
                id="academy-search"
                name="q"
                type="search"
                placeholder="What do you want to learn? e.g. React"
                autoComplete="off"
                className="min-h-11 min-w-0 flex-1 bg-transparent text-text outline-none placeholder:text-textMuted"
              />
              <Button type="submit">Search</Button>
            </form>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <span className="text-sm text-textMuted">Popular:</span>
              {POPULAR.map((term) => (
                <Link
                  key={term}
                  href={`/courses?q=${encodeURIComponent(term)}`}
                  className="inline-flex min-h-11 items-center rounded-pill border border-line bg-surface/60 px-4 text-sm text-textSoft transition-colors hover:border-violet hover:bg-violetSurface hover:text-text"
                >
                  {term}
                </Link>
              ))}
            </div>

            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-textSoft">
              {[
                'Live classes in the app',
                'Projects for your portfolio',
                'Verifiable certificate',
              ].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <Check aria-hidden className="size-4 text-lime" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <LivePreview className="mx-auto w-full max-w-lg lg:mx-0" />
        </div>
      </section>

      <section aria-labelledby="tracks" className="mx-auto max-w-[1240px] px-4 py-12">
        <h2 id="tracks" className="text-2xl font-bold sm:text-3xl">
          Choose a track
        </h2>
        <ul className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
          {TRACKS.map((track) => {
            const Icon = ICONS[track.icon];
            const count = courseCount(track.slug);
            return (
              <li key={track.slug}>
                <Link
                  href={`/courses?track=${track.slug}`}
                  className="flex h-full flex-col gap-4 rounded-card border border-line bg-surface p-4 transition-colors hover:border-violet"
                >
                  <span
                    aria-hidden
                    className={`flex size-11 items-center justify-center rounded-input ${track.tint}`}
                  >
                    <Icon className="size-5" />
                  </span>
                  <span>
                    <span className="block font-display font-bold">{track.name}</span>
                    <span className="mt-1 block text-sm text-textMuted">
                      {count === 0
                        ? 'Coming soon'
                        : `${count} ${count === 1 ? 'course' : 'courses'}`}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="featured" className="mx-auto max-w-[1240px] px-4 py-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs tracking-widest text-violet uppercase">Featured</p>
            <h2 id="featured" className="mt-2 text-2xl font-bold sm:text-3xl">
              Courses starting soon
            </h2>
          </div>
          <Link
            href="/courses"
            className="inline-flex min-h-11 items-center gap-1 font-medium text-violet hover:underline"
          >
            See all courses <ArrowRight aria-hidden className="size-4" />
          </Link>
        </div>
        <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {featuredCourses.map((course) => (
            <li key={course.slug} className="flex">
              <CourseCard course={course} />
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="how" className="mx-auto max-w-[1240px] px-4 py-12">
        <h2 id="how" className="text-2xl font-bold sm:text-3xl">
          How NexaTech works
        </h2>
        <ol className="mt-6 grid gap-5 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <li key={step.title} className="rounded-card border border-line bg-surface p-6">
              <span className="font-mono text-sm text-violet">
                {String(index + 1).padStart(2, '0')}
              </span>
              <h3 className="mt-3 text-xl font-bold">{step.title}</h3>
              <p className="mt-2 text-textMuted">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="instructors" className="mx-auto max-w-[1240px] px-4 py-12">
        <div className="flex flex-col gap-6 rounded-band bg-violet p-8 text-bg md:flex-row md:items-center md:justify-between md:p-12">
          <div>
            <p className="font-mono text-xs font-semibold tracking-widest uppercase">
              For instructors
            </p>
            <h2 id="instructors" className="mt-3 max-w-xl text-3xl font-bold sm:text-4xl">
              Teach what you know. Get paid automatically.
            </h2>
          </div>
          <Link
            href="/teach"
            className="inline-flex min-h-12 shrink-0 items-center justify-center rounded-pill bg-bg px-6 font-semibold text-text hover:bg-surface"
          >
            Apply to teach
          </Link>
        </div>
      </section>

      <section aria-labelledby="faq" className="mx-auto max-w-[1240px] px-4 py-16">
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
          <div className="lg:sticky lg:top-8 lg:self-start">
            <p className="font-mono text-xs tracking-widest text-violet uppercase">FAQ</p>
            <h2 id="faq" className="mt-2 text-3xl font-bold sm:text-4xl">
              Questions
            </h2>
            <p className="mt-4 max-w-sm text-textMuted">
              Quick answers about how courses, live classes and payments work.
            </p>
            <div className="mt-6 rounded-card border border-line bg-surface p-5">
              <p className="font-semibold">Still have a question?</p>
              <p className="mt-1 text-sm text-textMuted">
                Send a message and we will get back to you.
              </p>
              <Link
                href="/contact"
                className="mt-3 inline-flex min-h-11 items-center gap-1 font-medium text-violet hover:underline"
              >
                Contact us <ArrowRight aria-hidden className="size-4" />
              </Link>
            </div>
          </div>
          <FaqAccordion items={FAQ} />
        </div>
      </section>
    </>
  );
}
