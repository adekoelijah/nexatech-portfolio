import { Award, CalendarDays, Check, Clock, Lock, Star, Video } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { CoursePreview } from '@/components/academy/CoursePreview';
import { EnrollAction } from '@/components/academy/EnrollAction';
import { SaveCourseButton } from '@/components/academy/SaveCourseButton';
import { SyllabusAccordion } from '@/components/academy/SyllabusAccordion';
import {
  academyCourses,
  findCourse,
  formatNaira,
  lengthLabel,
  startsLabel,
  TRACKS,
  type AcademyCourse,
} from '@/lib/academy';
import { getLearnerCourses } from '@/lib/dashboard';
import { getOptionalSession } from '@/lib/session';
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
    openGraph: { title: `${course.title} Â· NexaTech Institute`, description: course.summary },
  };
}

/** Lesson kind, read from the lesson title until lessons carry a type of their own. */
function lessonType(title: string, format: AcademyCourse['format']) {
  if (/\bquiz|\btest\b/i.test(title)) return 'Quiz';
  if (/project|capstone|build |deploy|ship|portfolio|launch/i.test(title)) return 'Project';
  if (format === 'Live cohort' && /review|workshop|q&a|live|lab|clinic/i.test(title)) {
    return 'Live class';
  }
  return 'Video';
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

export default async function CoursePage({ params }: { params: Promise<{ slug: string }> }) {
  const course = findCourse((await params).slug);
  if (!course) notFound();

  const free = course.priceNgn === 0;
  // What this visitor already has. Signed-out visitors, and an unreachable API, see the default.
  const user = await getOptionalSession();
  const state = user
    ? ((await getLearnerCourses().catch(() => [])).find((c) => c.slug === course.slug)?.state ??
      'NONE')
    : 'NONE';
  const track = TRACKS.find((t) => t.slug === course.tracks[0]);
  const modules = course.modules.map((module) => ({
    title: module.title,
    lessons: module.lessons.map((title) => ({ title, type: lessonType(title, course.format) })),
  }));
  const lessonCount = modules.reduce((sum, m) => sum + m.lessons.length, 0);
  const liveCount = modules.reduce(
    (sum, m) => sum + m.lessons.filter((l) => l.type === 'Live class').length,
    0,
  );
  const ownerTaught = course.instructor === site.name;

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
        <div className="mx-auto max-w-[1240px] px-5 py-10 md:px-6 md:py-14">
          <nav aria-label="Breadcrumb" className="text-sm text-violetBody">
            <ol className="flex flex-wrap items-center gap-x-2">
              <li>
                <Link href="/courses" className="hover:text-text">
                  Courses
                </Link>
              </li>
              {track && (
                <>
                  <li aria-hidden>/</li>
                  <li>
                    <Link href={`/courses?track=${track.slug}`} className="hover:text-text">
                      {track.name}
                    </Link>
                  </li>
                </>
              )}
            </ol>
          </nav>
          <p className="mt-5 flex flex-wrap gap-2 text-xs font-semibold">
            <span className="rounded-pill bg-violet px-3 py-1 text-bg">{course.format}</span>
            <span className="rounded-pill border border-violetLine px-3 py-1 text-violetBody">
              {course.level}
            </span>
          </p>
          <h1 className="mt-4 max-w-3xl text-4xl leading-[1.05] font-bold tracking-tight sm:text-5xl md:text-6xl">
            {course.title}
          </h1>
          <p className="mt-5 max-w-2xl text-lg text-violetBody">{course.summary}</p>
          <ul className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-textSoft">
            <li className="flex items-center gap-3">
              <span
                aria-hidden
                className="flex size-9 items-center justify-center rounded-pill bg-violetLine text-xs font-semibold text-violetBody"
              >
                {initials(course.instructor)}
              </span>
              <span>
                <span className="sr-only">Instructor: </span>
                <span className="font-semibold text-text">{course.instructor}</span>
              </span>
            </li>
            <li className="flex items-center gap-2">
              <Clock aria-hidden className="size-4 text-violet" /> {lengthLabel(course)}
              {liveCount > 0 && ` Â· ${liveCount} live classes`}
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
        </div>
      </section>

      <div className="mx-auto flex max-w-[1240px] flex-wrap gap-10 px-5 py-12 md:px-6 md:py-16">
        <div className="min-w-0 flex-[999_1_560px] space-y-14">
          <section aria-labelledby="learn">
            <h2 id="learn" className="text-3xl font-bold">
              What you&apos;ll learn
            </h2>
            <ul className="mt-5 grid gap-x-8 gap-y-4 rounded-card border border-line bg-surface p-6 sm:grid-cols-2">
              {course.outcomes.map((item) => (
                <li key={item} className="flex gap-3 text-textSoft">
                  <Check aria-hidden className="mt-1 size-4 shrink-0 text-lime" />
                  {item}
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="project">
            <h2 id="project" className="text-3xl font-bold">
              What you&apos;ll build
            </h2>
            <figure className="mt-5 overflow-hidden rounded-card border border-line bg-surface">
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

          <section aria-labelledby="syllabus">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="syllabus" className="text-3xl font-bold">
                Syllabus
              </h2>
              <p className="text-sm text-textMuted">
                {modules.length} modules Â· {lessonCount} lessons
              </p>
            </div>
            <div className="mt-5">
              <SyllabusAccordion modules={modules} />
            </div>
          </section>

          <section aria-labelledby="instructor">
            <div className="flex flex-col gap-5 rounded-card border border-line bg-surface p-6 sm:flex-row sm:items-center">
              <span
                aria-hidden
                className="flex size-24 shrink-0 items-center justify-center rounded-card bg-surface3 font-display text-2xl font-bold text-textMuted"
              >
                {initials(course.instructor)}
              </span>
              <div>
                <h2
                  id="instructor"
                  className="font-mono text-xs font-medium tracking-[0.14em] text-violet uppercase"
                >
                  Your instructor
                </h2>
                <p className="mt-1 font-display text-2xl font-semibold">{course.instructor}</p>
                <p className="mt-2 text-textSoft">
                  {ownerTaught
                    ? 'A working developer who teaches the way the work gets done: you build real projects and get your code reviewed.'
                    : 'Courses from NexaTech Institute are taught by working developers and reviewed by the team before they open.'}
                </p>
                {ownerTaught && (
                  <Link
                    href="/about"
                    className="mt-3 inline-block font-semibold text-lime hover:opacity-80"
                  >
                    View portfolio â†’
                  </Link>
                )}
              </div>
            </div>
          </section>

          <section aria-labelledby="reviews">
            <h2 id="reviews" className="text-3xl font-bold">
              What learners say
            </h2>
            <div className="mt-5 flex flex-col items-start gap-3 rounded-card border border-dashed border-lineStrong p-6">
              <Star aria-hidden className="size-6 text-lime" />
              <p className="text-textSoft">
                Reviews appear here after the first cohort finishes. We only show reviews from
                learners who completed the course.
              </p>
            </div>
          </section>
        </div>

        <aside className="flex-[1_1_320px] lg:max-w-sm">
          <div className="rounded-panel border border-line bg-surface p-5 lg:sticky lg:top-8">
            <div className="relative overflow-hidden rounded-card">
              <CoursePreview
                preview={course.preview}
                color={course.color}
                className="aspect-[16/9]"
              />
            </div>
            <div className="mt-5 flex flex-wrap items-baseline gap-x-3">
              <p className="font-display text-4xl font-bold">{formatNaira(course.priceNgn)}</p>
            </div>

            <dl className="mt-4 rounded-input border border-line bg-bg px-4 py-3 text-sm">
              <dt className="text-textMuted">
                {course.format === 'Live cohort' ? 'Next cohort' : 'Format'}
              </dt>
              <dd className="mt-0.5 font-semibold">{startsLabel(course)}</dd>
            </dl>

            <div className="mt-5 space-y-3">
              <EnrollAction slug={course.slug} free={free} state={state} signedIn={Boolean(user)} />
              <SaveCourseButton slug={course.slug} />
            </div>

            <ul className="mt-6 space-y-3 border-t border-line pt-5 text-sm text-textSoft">
              {[
                free
                  ? 'Free, no card needed'
                  : course.format === 'Live cohort'
                    ? 'Weekly live classes inside the app'
                    : 'Learn at your own pace',
                'Projects reviewed by your instructor',
                'Verifiable certificate',
              ].map((line) => (
                <li key={line} className="flex gap-3">
                  <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-lime" />
                  {line}
                </li>
              ))}
            </ul>
            {!free && (
              <p className="mt-5 flex items-start gap-2 text-xs text-textMuted">
                <Lock aria-hidden className="mt-0.5 size-3.5 shrink-0" />
                Online payment opens soon. Enrolling holds your seat and opens the free lesson. The
                rest opens once your payment is confirmed. Questions? Write to {site.email}.
              </p>
            )}
          </div>
        </aside>
      </div>
    </>
  );
}
