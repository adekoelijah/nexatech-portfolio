'use client';

import { useSearchParams } from 'next/navigation';

import { categories, projects, type Category } from '@/lib/projects';
import { cn } from '@/lib/utils';

import { ProjectCard } from './ProjectCard';

const toParam = (category: Category) => category.toLowerCase().replace(' ', '-');

/** Filter pills and grid. The choice is kept in `?type=` so it can be shared. */
export function ProjectExplorer() {
  const type = useSearchParams().get('type');
  const active = categories.find((category) => toParam(category) === type);

  // Next.js keeps useSearchParams in step with the history API, with no server round trip.
  const select = (category?: Category) => {
    const query = category ? `?type=${toParam(category)}` : '';
    window.history.replaceState(null, '', `${window.location.pathname}${query}`);
  };

  return <ProjectGrid active={active} onSelect={select} />;
}

export function ProjectGrid({
  active,
  onSelect,
}: {
  active?: Category;
  onSelect?: (category?: Category) => void;
}) {
  const visible = active ? projects.filter((project) => project.category === active) : projects;

  return (
    <>
      <div role="group" aria-label="Filter projects" className="mt-8 flex flex-wrap gap-2">
        {[undefined, ...categories].map((category) => (
          <button
            key={category ?? 'All'}
            type="button"
            aria-pressed={category === active}
            onClick={() => onSelect?.(category)}
            className={cn(
              'min-h-11 cursor-pointer rounded-pill border px-4 text-sm font-medium',
              category === active
                ? 'border-lime bg-lime text-bg'
                : 'border-line text-textSoft hover:border-lineStrong',
            )}
          >
            {category ?? 'All'}
          </button>
        ))}
      </div>
      <p role="status" className="sr-only">
        {visible.length} projects shown
      </p>
      <h2 className="sr-only">Projects</h2>
      {visible.length > 0 ? (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((project) => (
            <ProjectCard key={project.slug} project={project} />
          ))}
        </div>
      ) : (
        <p className="mt-8 rounded-card border border-dashed border-lineStrong p-8 text-textMuted">
          No {active?.toLowerCase()} projects published yet.
        </p>
      )}
    </>
  );
}
