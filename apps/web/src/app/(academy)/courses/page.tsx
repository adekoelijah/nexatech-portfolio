import { ArrowRight, SearchX } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';

import { CatalogueFilters } from '@/components/academy/CatalogueFilters';
import { CourseCard } from '@/components/academy/CourseCard';
import { cn } from '@/lib/utils';
import { parseQuery, queryString, searchCourses } from '@/lib/academy';

export const metadata: Metadata = {
  title: 'All courses',
  description:
    'Live cohorts and self-paced courses in frontend, backend, full-stack and UI/UX design. Filter by track, level and price.',
  alternates: { canonical: '/courses' },
};

export default async function CoursesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = parseQuery(await searchParams);
  const { items, total, pages, page } = searchCourses(query);
  const activeCount = query.tracks.length + query.levels.length + (query.price !== 'any' ? 1 : 0);
  const hasFilters = activeCount > 0 || Boolean(query.q) || Boolean(query.format);

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-12 md:py-16">
      <div>
        <CatalogueFilters
          query={query}
          total={total}
          activeCount={activeCount}
          header={
            <header className="max-w-2xl">
              <h1 className="text-5xl font-bold sm:text-6xl">All courses</h1>
              <p className="mt-3 text-lg text-textSoft">
                Live cohorts and self-paced courses, taught by people who build for a living.
              </p>
            </header>
          }
        >
          {items.length === 0 ? (
            <div className="flex flex-col items-center rounded-card border border-dashed border-lineStrong px-6 py-16 text-center">
              <span
                aria-hidden
                className="flex size-16 items-center justify-center rounded-card bg-surface3 text-violet"
              >
                <SearchX className="size-7" />
              </span>
              <h2 className="mt-5 text-xl font-bold">No courses match</h2>
              <p className="mt-2 max-w-sm text-textMuted">
                Try a different word or remove a filter. New courses are added often.
              </p>
              {hasFilters && (
                <Link
                  href="/courses"
                  className="mt-6 inline-flex min-h-11 items-center rounded-pill bg-lime px-6 font-semibold text-bg"
                >
                  Clear filters
                </Link>
              )}
            </div>
          ) : (
            <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {items.map((course) => (
                <li key={course.slug} className="flex">
                  <CourseCard course={course} />
                </li>
              ))}
            </ul>
          )}

          {pages > 1 && (
            <nav
              aria-label="Pagination"
              className="mt-10 flex flex-wrap items-center justify-center gap-2"
            >
              {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
                <Link
                  key={n}
                  href={`/courses${queryString({ ...query, page: n })}`}
                  aria-current={n === page ? 'page' : undefined}
                  aria-label={`Page ${n}`}
                  className={cn(
                    'inline-flex size-11 items-center justify-center rounded-input border font-medium',
                    n === page
                      ? 'border-violet bg-violet text-bg'
                      : 'border-lineStrong hover:border-violet',
                  )}
                >
                  {n}
                </Link>
              ))}
              {page < pages && (
                <Link
                  href={`/courses${queryString({ ...query, page: page + 1 })}`}
                  className="inline-flex min-h-11 items-center gap-1 rounded-input border border-lineStrong px-4 font-medium hover:border-violet"
                >
                  Next <ArrowRight aria-hidden className="size-4" />
                </Link>
              )}
            </nav>
          )}
        </CatalogueFilters>
      </div>
    </div>
  );
}
