import { Award, CalendarDays, Check, Clock, Video } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { CoursePreview } from '@/components/academy/CoursePreview';
import { FaqAccordion } from '@/components/academy/FaqAccordion';
import { Button } from '@/components/ui/Button';
import { academyCourses, findCourse, formatNaira, lengthLabel, startsLabel } from '@/lib/academy';
import { site } from '@/lib/site';

export const dynamicParams = false;

export function generateStaticParams() {
  return academyCourses.map((course) => ({ slug: course.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const course = findCourse((await params).slug);
  if (!course) return {};
  return {
    title: course.title,
    description: course.summary,
    alternates: { canonical: `/courses/${course.slug}` },
  };
}

export default async function CoursePage({ params }: { params: Promise<{ slug: string }> }) {
  const course = findCourse((await params).slug);
  if (!course) notFound();

  const free = course.priceNgn === 0;
  const lessonCount = course.modules.reduce((sum, m) => sum + m.lessons.length, 0);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Course',
    name: course.title,
    description: course.summary,
    provider: { '@type': 'Organization', name: 'NexaTech Institute' },
    offers: { '@type': 'Offer', priceCurrency: 'NGN', price: course.priceNgn },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />

      <section className="border-b border-violetLine bg-violetBg">
        <div className="mx-auto max-w-[1240px] px-4 py-12 md:py-16">
          <nav aria-label="Breadcrumb" className="text-sm">
            <Link href="/courses" className="text-textSoft hover:text-text">
              ← All courses
            </Link>
          </nav>
          <p className="mt-6 flex flex-wrap gap-2 text-xs font-semibold">
            <span className="rounded-pill bg-violetLine px-3 py-1">{course.format}</span>
            <span className="rounded-pill border border-violetLine px-3 py-1">{course.level}</span>
          </p>
          <h1 className="mt-4 max-w-3xl text-4xl font-bold sm:text-5xl">{course.title}</h1>
          <p className="mt-4 max-w-2xl text-lg text-textSoft">{course.summary}</p>
          <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-textSoft">
            <li className="flex items-center gap-2">
              <Clock aria-hidden className="size-4 text-violet" /> {lengthLabel(course)}
            </li>
            <li className="flex items-center gap-2">
              <Video aria-hidden className="size-4 text-violet" /> {lessonCount} lessons
            </li>
            <li className="flex items-center gap-2">
              <CalendarDays aria-hidden className="size-4 text-violet" /> {startsLabel(course)}
            </li>
            <li className="flex items-center gap-2">
              <Award aria-hidden className="size-4 text-violet" /> Certificate included
            </li>
          </ul>
          <p className="mt-6 text-sm text-textSoft">
            Taught by <span className="font-semibold text-text">{course.instructor}</span>
          </p>
        </div>
      </section>

      <div className="mx-auto flex max-w-[1240px] flex-wrap gap-10 px-4 py-12">
        <div className="min-w-0 flex-[999_1_560px] space-y-12">
          <section aria-labelledby="project">
            <h2 id="project" className="text-2xl font-bold">
              What you&apos;ll build
            </h2>
            <figure className="mt-4 overflow-hidden rounded-card border border-line bg-surface">
              <CoursePreview
                preview={course.preview}
                color={course.color}
                className="aspect-[16/9]"
              />
              <figcaption className="border-t border-line px-5 py-3 text-sm text-textMuted">
                {course.project}
              </figcaption>
            </figure>
          </section>

          <section aria-labelledby="learn">
            <h2 id="learn" className="text-2xl font-bold">
              What you&apos;ll learn
            </h2>
            <ul className="mt-4 grid gap-3 rounded-card border border-line bg-surface p-6 sm:grid-cols-2">
              {course.outcomes.map((item) => (
                <li key={item} className="flex gap-3 text-textSoft">
                  <Check aria-hidden className="mt-1 size-4 shrink-0 text-lime" />
                  {item}
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="syllabus">
            <h2 id="syllabus" className="text-2xl font-bold">
              Syllabus
            </h2>
            <div className="mt-4">
              <FaqAccordion
                items={course.modules.map((module) => ({
                  question: module.title,
                  answer: module.lessons.join(' · '),
                }))}
              />
            </div>
          </section>
        </div>

        <aside className="flex-[1_1_320px] lg:max-w-sm">
          <div className="rounded-panel border border-violetLine bg-violetBg p-6 lg:sticky lg:top-8">
            <p className="font-display text-4xl font-bold">{formatNaira(course.priceNgn)}</p>
            <p className="mt-1 text-sm text-textMuted">{startsLabel(course)}</p>
            <Button asChild block className="mt-6 min-h-13">
              <Link href="/contact?kind=COURSE">{free ? 'Get access' : 'Ask to enroll'}</Link>
            </Button>
            <p className="mt-3 text-sm text-textMuted">
              Online enrollment and payment open soon. Send a message to reserve your seat, or write
              to {site.email}.
            </p>
            <ul className="mt-6 space-y-3 border-t border-violetLine pt-5 text-sm text-textSoft">
              {[
                free ? 'Free, no card needed' : 'Live classes inside the app',
                'Projects reviewed by your instructor',
                'Certificate you can verify online',
              ].map((line) => (
                <li key={line} className="flex gap-3">
                  <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-lime" />
                  {line}
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </>
  );
}
