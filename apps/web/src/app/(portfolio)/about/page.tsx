import { Download } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';

import { Button } from '@/components/ui/Button';
import { contactHref, githubProfile, site } from '@/lib/site';
import { cn } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'About',
  description: `${site.name} is a full-stack developer and the founder of NexaTech Institute.`,
};

const CONTAINER = 'mx-auto max-w-6xl px-4';

// Only things the public record backs up: the repositories go back to 2023.
const experience = [
  {
    period: '2026 to now',
    title: 'Founder and lead instructor, NexaTech Institute',
    text: 'Building the learning platform and teaching full-stack development.',
    current: true,
  },
  {
    period: '2023 to now',
    title: 'Freelance developer',
    text: 'Websites and web apps for education, finance and food, published openly on GitHub.',
  },
  {
    period: '2023',
    title: 'First public projects',
    text: 'Started shipping to GitHub: a faculty blog, a gym site and early React apps.',
  },
];

const skills = [
  { title: 'Frontend', items: ['TypeScript', 'React', 'Next.js', 'Tailwind CSS'] },
  { title: 'Backend', items: ['Node.js', 'Express', 'MongoDB', 'REST APIs'] },
  { title: 'Tools and cloud', items: ['Git', 'Docker', 'Vercel', 'GitHub Actions'] },
  { title: 'Design and teaching', items: ['Figma', 'Curriculum design', 'Mentoring'] },
];

const hasCv = site.cv !== '';

const initials = site.name
  .split(' ')
  .map((part) => part[0])
  .slice(0, 2)
  .join('');

export default function AboutPage() {
  return (
    <>
      <section
        className={`${CONTAINER} grid items-center gap-12 py-16 md:py-24 lg:grid-cols-[2fr_3fr]`}
      >
        <div className="relative mx-auto w-full max-w-sm lg:mx-0">
          {/* Offset outline frame behind the portrait. */}
          <div
            aria-hidden
            className="absolute top-6 left-6 size-full rounded-card border-2 border-lime"
          />
          <div className="relative flex aspect-[4/5] items-center justify-center rounded-card border border-line bg-surface">
            <span aria-hidden className="font-display text-8xl font-bold text-lime">
              {initials}
            </span>
            <span className="sr-only">Portrait of {site.name}</span>
          </div>
        </div>

        <div className="min-w-0">
          <p className="text-xs font-bold tracking-widest text-lime uppercase">About me</p>
          <h1 className="mt-4 text-[2.5rem] font-bold sm:text-6xl">
            Hi, I&apos;m {site.name}. I build, then I teach.
          </h1>
          <p className="mt-6 max-w-xl text-lg text-textSoft">
            I&apos;m a full-stack developer in {site.city.split(',')[0]}. I build web apps from the
            database to the interface and publish the work on GitHub. NexaTech Institute is where I
            turn those projects into courses.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            {hasCv && (
              <Button asChild>
                <a href={site.cv} download>
                  <Download aria-hidden className="size-4" />
                  Download CV
                </a>
              </Button>
            )}
            <Button asChild variant={hasCv ? 'secondary' : 'primary'}>
              <Link href={contactHref}>Get in touch</Link>
            </Button>
            {githubProfile && (
              <Button asChild variant="secondary">
                <a href={githubProfile} target="_blank" rel="noreferrer">
                  GitHub ↗
                </a>
              </Button>
            )}
          </div>
        </div>
      </section>

      <section className={`${CONTAINER} grid gap-10 py-12 md:grid-cols-[1fr_2fr]`}>
        <div>
          <p className="text-xs tracking-widest text-textMuted uppercase">Experience</p>
          <h2 className="mt-3 text-4xl font-bold">Where I&apos;ve worked</h2>
        </div>
        <ol className="relative border-l border-line">
          {experience.map((job) => (
            <li key={job.title} className="relative pb-10 pl-8 last:pb-0">
              <span
                aria-hidden
                className={cn(
                  'absolute top-1.5 -left-[7px] size-3.5 rounded-pill',
                  job.current ? 'bg-lime' : 'bg-lineStrong',
                )}
              />
              <p className="font-mono text-xs text-textMuted">{job.period}</p>
              <h3 className="mt-2 text-xl font-bold">{job.title}</h3>
              <p className="mt-1 text-textMuted">{job.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className={`${CONTAINER} py-12`}>
        <p className="text-xs tracking-widest text-textMuted uppercase">Skills</p>
        <h2 className="mt-3 text-4xl font-bold">What I work with</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {skills.map((group) => (
            <div key={group.title} className="rounded-card border border-line bg-surface p-6">
              <h3 className="text-lg font-bold">{group.title}</h3>
              <ul className="mt-4 flex flex-wrap gap-2">
                {group.items.map((item) => (
                  <li key={item} className="rounded-pill bg-surface2 px-3 py-1 font-mono text-xs">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className={`${CONTAINER} py-12`}>
        <div className="flex flex-col gap-6 rounded-card border border-violetLine bg-violetBg p-8 md:flex-row md:items-center md:justify-between md:p-12">
          <div>
            <p className="text-xs font-bold tracking-widest text-violet uppercase">
              Why NexaTech Institute
            </p>
            <h2 className="mt-3 text-3xl font-bold md:text-4xl">
              Learn from the work, not the slides.
            </h2>
            <p className="mt-3 max-w-xl text-textSoft">
              Every course is built around a real product I&apos;ve shipped, so you learn the
              decisions behind the code, not just the syntax.
            </p>
          </div>
          <Button asChild variant="academy" className="shrink-0">
            <Link href="/#academy">Explore courses</Link>
          </Button>
        </div>
      </section>
    </>
  );
}
