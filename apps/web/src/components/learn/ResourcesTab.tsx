import type { LessonView } from '@nexatech/shared';
import { ExternalLink } from 'lucide-react';

const KIND: Record<string, string> = { LINK: 'Link', FILE: 'File', REPO: 'Repository' };

export function ResourcesTab({ resources }: { resources: LessonView['content']['resources'] }) {
  if (resources.length === 0) {
    return <p className="text-textMuted">This lesson has no extra resources.</p>;
  }
  return (
    <ul className="max-w-[70ch] space-y-3">
      {resources.map((resource) => (
        <li key={resource.url}>
          <a
            href={resource.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-14 items-center gap-3 rounded-card border border-line bg-surface px-5 py-3 transition-colors hover:border-lineStrong"
          >
            <span className="min-w-0 flex-1">
              <span className="block font-semibold [overflow-wrap:anywhere]">
                {resource.label}
                <span className="sr-only"> (opens in a new tab)</span>
              </span>
              <span className="block text-[0.8125rem] text-textMuted">{KIND[resource.kind]}</span>
            </span>
            <ExternalLink aria-hidden className="size-4 shrink-0 text-textMuted" />
          </a>
        </li>
      ))}
    </ul>
  );
}
