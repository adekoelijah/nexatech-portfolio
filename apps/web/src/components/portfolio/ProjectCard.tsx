import Link from 'next/link';

import type { Project } from '@/lib/projects';
import { githubProfile } from '@/lib/site';

import { ProjectVisual } from './ProjectVisual';

const EXTERNAL = 'relative z-10 inline-flex min-h-11 items-center rounded-input text-sm';

export function ProjectCard({ project }: { project: Project }) {
  return (
    <article className="relative flex flex-col overflow-hidden rounded-card border border-line bg-surface transition-transform duration-300 hover:-translate-y-1 hover:border-lineStrong">
      <ProjectVisual project={project} className="h-60 border-b border-line" />
      <div className="flex flex-1 flex-col gap-3 p-6">
        <p className="flex justify-between text-xs text-textMuted">
          <span>{project.category}</span>
          <span>{project.year}</span>
        </p>
        <h3 className="text-xl font-bold">{project.title}</h3>
        <p className="text-sm text-textMuted">{project.summary}</p>
        <ul className="flex flex-wrap gap-2">
          {project.tags.map((tag) => (
            <li key={tag} className="rounded-pill bg-surface2 px-3 py-1 font-mono text-xs">
              {tag}
            </li>
          ))}
        </ul>
        <div className="mt-auto">
          {/* The pseudo-element stretches this link over the card; the others sit above it. */}
          <Link
            href={`/projects/${project.slug}`}
            className="inline-flex min-h-11 items-center rounded-input text-sm font-semibold text-lime after:absolute after:inset-0"
          >
            Read case study →<span className="sr-only"> of {project.title}</span>
          </Link>
          <p className="flex flex-wrap gap-x-5 border-t border-line pt-1">
            {project.demo && (
              <a
                href={project.demo}
                target="_blank"
                rel="noreferrer"
                className={`${EXTERNAL} font-semibold text-violet`}
              >
                Live preview ↗<span className="sr-only"> of {project.title}</span>
              </a>
            )}
            <a
              href={`${githubProfile}/${project.repo}`}
              target="_blank"
              rel="noreferrer"
              className={`${EXTERNAL} text-textSoft hover:text-text`}
            >
              GitHub ↗<span className="sr-only"> code for {project.title}</span>
            </a>
          </p>
        </div>
      </div>
    </article>
  );
}
