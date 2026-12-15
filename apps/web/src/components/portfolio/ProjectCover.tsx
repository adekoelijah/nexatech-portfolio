import type { CoverColor, Project } from '@/lib/projects';
import { cn } from '@/lib/utils';

const COLORS: Record<CoverColor, string> = {
  lime: 'bg-coverLime',
  violet: 'bg-violetSurface',
  teal: 'bg-coverTeal',
  brown: 'bg-coverBrown',
  surface: 'bg-surface2',
};

/** Decorative cover: a tinted field, the project's initial and a small mock card. */
export function ProjectCover({ project, className }: { project: Project; className?: string }) {
  return (
    <div aria-hidden className={cn('relative overflow-hidden', COLORS[project.color], className)}>
      <span className="absolute -top-6 right-4 font-display text-[10rem] leading-none font-bold text-text/10 select-none">
        {project.title[0]?.toUpperCase()}
      </span>
      <div className="absolute bottom-5 left-5 w-40 rounded-input border border-text/10 bg-bg/70 p-3">
        <div className="h-2 w-2/3 rounded-pill bg-lime" />
        <div className="mt-2 h-2 rounded-pill bg-text/25" />
        <div className="mt-2 h-2 w-4/5 rounded-pill bg-text/15" />
      </div>
    </div>
  );
}
