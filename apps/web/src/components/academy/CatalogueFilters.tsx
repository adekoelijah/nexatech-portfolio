'use client';

import { Search, SlidersHorizontal } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useRef, useState, type FormEvent, type ReactNode } from 'react';

import {
  FORMATS,
  LEVELS,
  PRICES,
  SORTS,
  TRACKS,
  courseCount,
  type CatalogueQuery,
} from '@/lib/academy';
import { cn } from '@/lib/utils';

const OPTION =
  'flex min-h-11 cursor-pointer items-center gap-3 rounded-input text-[15px] text-textSoft hover:text-text';

/**
 * The whole toolbar is one GET form, so it works without JavaScript and every choice lands in
 * the URL. With JavaScript it updates as you click, without a full page load.
 */
export function CatalogueFilters({
  query,
  total,
  activeCount,
  header,
  children,
}: {
  query: CatalogueQuery;
  total: number;
  activeCount: number;
  /** The page title block, shown on the left of the search box. */
  header: ReactNode;
  children: ReactNode;
}) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const [open, setOpen] = useState(false);

  function apply() {
    if (!form.current) return;
    const params = new URLSearchParams();
    for (const [key, value] of new FormData(form.current)) {
      if (typeof value === 'string' && value && value !== 'any') params.append(key, value);
    }
    if (params.get('sort') === 'soonest') params.delete('sort');
    const text = params.toString();
    router.push(text ? `/courses?${text}` : '/courses', { scroll: false });
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    apply();
  }

  return (
    <form
      ref={form}
      action="/courses"
      method="get"
      onSubmit={onSubmit}
      onChange={(event) => {
        // Typing in the search box waits for Enter.
        if (!(event.target instanceof HTMLInputElement && event.target.name === 'q')) apply();
      }}
    >
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">{header}</div>
        <div className="flex w-full gap-3 md:w-auto">
          <div className="relative flex-1 md:w-[420px] md:flex-none">
            <Search
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-5 size-[18px] -translate-y-1/2 text-textMuted"
            />
            <label htmlFor="catalogue-search" className="sr-only">
              Search courses
            </label>
            <input
              id="catalogue-search"
              name="q"
              type="search"
              defaultValue={query.q}
              placeholder="Search courses"
              className="min-h-14 w-full rounded-pill border border-line bg-surface pr-5 pl-12 text-text outline-none placeholder:text-textMuted focus:border-violet focus:ring-4 focus:ring-violet/25"
            />
          </div>
          <button
            type="button"
            aria-expanded={open}
            aria-controls="catalogue-filters"
            onClick={() => setOpen((v) => !v)}
            className="flex min-h-14 items-center justify-center gap-2 rounded-pill border border-lineStrong px-5 font-medium lg:hidden"
          >
            <SlidersHorizontal aria-hidden className="size-4" />
            Filters{activeCount > 0 && ` (${activeCount})`}
          </button>
        </div>
      </div>

      <div className="mt-10 flex flex-col gap-8 lg:flex-row lg:gap-12">
        <div
          id="catalogue-filters"
          className={cn(
            'w-full shrink-0 flex-col gap-8 lg:flex lg:w-[220px]',
            open ? 'flex' : 'hidden',
          )}
        >
          <fieldset>
            <legend className="mb-2 text-[15px] font-semibold">Track</legend>
            {TRACKS.map((track) => {
              const empty = courseCount(track.slug) === 0;
              return (
                <label key={track.slug} className={cn(OPTION, empty && 'opacity-50')}>
                  <input
                    type="checkbox"
                    name="track"
                    value={track.slug}
                    defaultChecked={query.tracks.includes(track.slug)}
                    className="size-[18px] accent-violet"
                  />
                  {track.name}
                  {empty && <span className="ml-auto text-xs text-textMuted">Soon</span>}
                </label>
              );
            })}
          </fieldset>
          <fieldset>
            <legend className="mb-2 text-[15px] font-semibold">Level</legend>
            {LEVELS.map((level) => (
              <label key={level} className={OPTION}>
                <input
                  type="checkbox"
                  name="level"
                  value={level}
                  defaultChecked={query.levels.includes(level)}
                  className="size-[18px] accent-violet"
                />
                {level}
              </label>
            ))}
          </fieldset>
          <fieldset>
            <legend className="mb-2 text-[15px] font-semibold">Price</legend>
            {PRICES.map((price) => (
              <label key={price.value} className={OPTION}>
                <input
                  type="radio"
                  name="price"
                  value={price.value}
                  defaultChecked={query.price === price.value}
                  className="size-[18px] accent-violet"
                />
                {price.label}
              </label>
            ))}
          </fieldset>
          <noscript>
            <button
              type="submit"
              className="min-h-11 rounded-pill bg-lime px-5 font-semibold text-bg"
            >
              Apply filters
            </button>
          </noscript>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <fieldset className="flex flex-wrap gap-2">
              <legend className="sr-only">Format</legend>
              {[{ value: '', label: 'All' }, ...FORMATS].map((format) => (
                <label key={format.value} className="cursor-pointer">
                  <input
                    type="radio"
                    name="format"
                    value={format.value}
                    defaultChecked={query.format === format.value}
                    className="peer sr-only"
                  />
                  <span className="inline-flex min-h-11 items-center rounded-pill border border-lineStrong px-5 text-[15px] font-medium text-textSoft peer-checked:border-violet peer-checked:bg-violet peer-checked:text-bg peer-focus-visible:ring-4 peer-focus-visible:ring-violet/30 hover:border-violet">
                    {format.label}
                  </span>
                </label>
              ))}
            </fieldset>
            <div className="flex items-center gap-3">
              <label htmlFor="catalogue-sort" className="text-sm text-textMuted">
                Sort by
              </label>
              <select
                id="catalogue-sort"
                name="sort"
                defaultValue={query.sort}
                className="min-h-11 rounded-input border border-lineStrong bg-surface px-3 text-[15px] outline-none focus:border-violet"
              >
                {SORTS.map((sort) => (
                  <option key={sort.value} value={sort.value}>
                    {sort.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <p role="status" className="mt-4 text-sm text-textMuted">
            {total} {total === 1 ? 'course' : 'courses'}
          </p>
          <div className="mt-4">{children}</div>
        </div>
      </div>
    </form>
  );
}
