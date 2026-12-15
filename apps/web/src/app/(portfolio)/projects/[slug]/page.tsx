import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { CaseStudyToc } from '@/components/portfolio/CaseStudyToc';
import { ProjectVisual } from '@/components/portfolio/ProjectVisual';
import { Button } from '@/components/ui/Button';
import { findProject, projects } from '@/lib/projects';
import { githubProfile } from '@/lib/site';
import { cn } from '@/lib/utils';

type Props = { params: Promise<{ slug: string }> };

const SECTIONS = [
  { id: 'problem', label: 'The problem' },
  { id: 'architecture', label: 'Architecture' },
  { id: 'features', label: 'Key features' },
  { id: 'results', label: 'Results' },
  { id: 'learned', label: 'What I learned' },
];

export const dynamicParams = false;

export function generateStaticParams() {
  return projects.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const project = findProject((await params).slug);
  return project ? { title: `${project.title} case study`, description: project.summary } : {};
}

export default async function CaseStudyPage({ params }: Props) {
  const project = findProject((await params).slug);
  if (!project) notFound();

  const { caseStudy } = project;
  const next = projects[(projects.indexOf(project) + 1) % projects.length] ?? project;
  const code = `${githubProfile}/${project.repo}`;

  return (
    <article className="mx-auto max-w-6xl px-4 py-12">
      <Link
        href="/projects"
        className="inline-flex min-h-11 items-center text-sm text-textMuted hover:text-text"
      >
        ← All projects
      </Link>

      <header className="mt-4">
        <p className="flex gap-2 text-xs">
          <span className="rounded-pill bg-lime px-3 py-1 font-semibold text-bg">Case study</span>
          <span className="rounded-pill border border-line px-3 py-1">{project.category}</span>
        </p>
        <h1 className="mt-5 text-5xl font-bold break-words md:text-7xl">{project.title}</h1>
        <p className="mt-4 max-w-2xl text-lg text-textSoft">{project.summary}</p>

        <dl className="mt-10 grid gap-6 border-y border-line py-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ['Role', caseStudy.role],
            ['Timeline', caseStudy.timeline],
            ['Stack', project.tags.join(', ')],
          ].map(([term, value]) => (
            <div key={term}>
              <dt className="text-xs tracking-widest text-textMuted uppercase">{term}</dt>
              <dd className="mt-2 text-sm font-semibold">{value}</dd>
            </div>
          ))}
          <div>
            <dt className="text-xs tracking-widest text-textMuted uppercase">Links</dt>
            <dd className="mt-2 flex flex-wrap gap-2">
              {project.demo && (
                <Button asChild>
                  <a href={project.demo} target="_blank" rel="noreferrer">
                    Live preview ↗
                  </a>
                </Button>
              )}
              <Button asChild variant="secondary">
                <a href={code} target="_blank" rel="noreferrer">
                  GitHub ↗
                </a>
              </Button>
            </dd>
          </div>
        </dl>
      </header>

      {project.screenshot ? (
        // A browser window around the snapshot, so it reads as a real site.
        <figure className="mt-10 overflow-hidden rounded-card border border-line bg-surface">
          <div className="flex items-center gap-3 border-b border-line px-4 py-3">
            <span aria-hidden className="flex gap-1.5">
              <span className="size-2.5 rounded-pill bg-lineStrong" />
              <span className="size-2.5 rounded-pill bg-lineStrong" />
              <span className="size-2.5 rounded-pill bg-lineStrong" />
            </span>
            {project.demo && (
              <span className="min-w-0 flex-1 truncate rounded-pill bg-surface2 px-4 py-1 text-center font-mono text-xs text-textMuted">
                {new URL(project.demo).host}
                {new URL(project.demo).pathname.replace(/\/$/, '')}
              </span>
            )}
          </div>
          <Image
            src={project.screenshot.src}
            alt={project.screenshot.alt}
            width={1440}
            height={900}
            priority
            sizes="(min-width: 1280px) 1152px, 100vw"
            className="aspect-video w-full object-cover object-top"
          />
          <figcaption className="sr-only">Snapshot of {project.title}</figcaption>
        </figure>
      ) : (
        <ProjectVisual
          project={project}
          className="mt-10 aspect-video rounded-card border border-line"
        />
      )}

      <div className="mt-14 grid gap-12 lg:grid-cols-[200px_1fr]">
        <CaseStudyToc sections={SECTIONS} />

        <div className="max-w-3xl min-w-0 space-y-14">
          <section id="problem" className="scroll-mt-8">
            <h2 className="text-3xl font-bold">The problem</h2>
            <p className="mt-4 text-textSoft">{caseStudy.problem}</p>
          </section>

          <section id="architecture" className="scroll-mt-8">
            <h2 className="text-3xl font-bold">Architecture</h2>
            <ol className="mt-6 flex flex-col items-stretch gap-3 md:flex-row md:items-center">
              {caseStudy.architecture.map((node, i) => (
                <li key={node} className="contents">
                  {i > 0 && (
                    <span aria-hidden className="rotate-90 self-center text-textMuted md:rotate-0">
                      →
                    </span>
                  )}
                  <span
                    className={cn(
                      'flex-1 rounded-input border p-4 text-center font-mono text-sm',
                      i === 1 ? 'border-lime bg-lime/10 text-lime' : 'border-line bg-surface',
                    )}
                  >
                    {node}
                  </span>
                </li>
              ))}
            </ol>
          </section>

          <section id="features" className="scroll-mt-8">
            <h2 className="text-3xl font-bold">Key features</h2>
            <ol className="mt-6 grid gap-4 md:grid-cols-3">
              {caseStudy.features.map((feature, i) => (
                <li key={feature.title} className="rounded-card border border-line bg-surface p-5">
                  <p className="font-mono text-xs text-lime">0{i + 1}</p>
                  <h3 className="mt-3 font-bold">{feature.title}</h3>
                  <p className="mt-2 text-sm text-textMuted">{feature.text}</p>
                </li>
              ))}
            </ol>
          </section>

          <section id="results" className="scroll-mt-8">
            <h2 className="text-3xl font-bold">Results</h2>
            <ul className="mt-6 grid gap-6 sm:grid-cols-3">
              {caseStudy.results.map((result) => (
                <li key={result.label} className="border-t-2 border-lime pt-4">
                  <p className="font-display text-4xl font-bold">{result.value}</p>
                  <p className="mt-1 text-sm text-textMuted">{result.label}</p>
                </li>
              ))}
            </ul>
          </section>

          <section id="learned" className="scroll-mt-8">
            <h2 className="text-3xl font-bold">What I learned</h2>
            <p className="mt-4 text-textSoft">{caseStudy.learned}</p>
          </section>

          <aside className="rounded-card border border-violetLine bg-violetBg p-6">
            <h2 className="text-2xl font-bold">Learn how I built this</h2>
            <p className="mt-2 text-textSoft">
              The skills behind this project are taught at NexaTech Institute.
            </p>
            <Button asChild variant="academy" className="mt-5">
              <Link href="/#academy">See the courses</Link>
            </Button>
          </aside>
        </div>
      </div>

      <Link
        href={`/projects/${next.slug}`}
        className="mt-16 flex items-center justify-between gap-4 rounded-card border border-line bg-surface p-8 hover:border-lineStrong"
      >
        <span>
          <span className="block text-xs tracking-widest text-textMuted uppercase">
            Next project
          </span>
          <span className="mt-2 block font-display text-3xl font-bold">{next.title}</span>
        </span>
        <span
          aria-hidden
          className="flex size-14 shrink-0 items-center justify-center rounded-pill bg-lime text-2xl text-bg"
        >
          →
        </span>
      </Link>
    </article>
  );
}
