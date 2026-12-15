import Link from 'next/link';

import { CodeWindow } from '@/components/portfolio/CodeWindow';
import { GitHubActivity } from '@/components/portfolio/GitHubActivity';
import { ProjectCard } from '@/components/portfolio/ProjectCard';
import { Button } from '@/components/ui/Button';
import { cohort, courses, services, stack, testimonials } from '@/lib/content';
import { formatDate, posts } from '@/lib/posts';
import { projects } from '@/lib/projects';
import { contactHref, site } from '@/lib/site';

const CONTAINER = 'mx-auto max-w-6xl px-4';

export default function HomePage() {
  return (
    <>
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(var(--color-line)_1px,transparent_1px),linear-gradient(90deg,var(--color-line)_1px,transparent_1px)] mask-[radial-gradient(ellipse_at_top,black,transparent_70%)] bg-size-[56px_56px] opacity-50"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -top-40 -left-40 size-[32rem] rounded-pill bg-lime/10 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -right-40 top-20 size-[32rem] rounded-pill bg-violet/20 blur-3xl"
        />

        <div
          className={`${CONTAINER} relative grid items-center gap-10 py-16 md:py-24 lg:grid-cols-2`}
        >
          <div className="min-w-0">
            <p className="inline-flex items-center gap-2 rounded-pill border border-line bg-surface px-4 py-1.5 text-sm">
              <span aria-hidden className="size-2 rounded-pill bg-lime" />
              Available for freelance projects
            </p>
            <h1 className="mt-6 text-[2.5rem] font-bold sm:text-6xl">
              I build software that works, and teach others to{' '}
              <span className="text-lime">build it too.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg text-textSoft">
              I&apos;m {site.name}, a full-stack developer and the founder of NexaTech Institute. I
              design and ship web apps end to end, then turn what I learn into courses.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild>
                <a href="#work">View my work →</a>
              </Button>
              <Button asChild variant="secondary">
                <Link href="/academy">Join NexaTech Institute</Link>
              </Button>
            </div>
          </div>
          <div className="min-w-0 lg:rotate-1">
            <CodeWindow />
          </div>
        </div>
      </section>

      <section aria-label="My stack" className="border-y border-line">
        <div className={`${CONTAINER} flex flex-wrap items-center gap-2 py-5`}>
          <p className="mr-2 text-xs tracking-widest text-textMuted uppercase">My stack</p>
          <ul className="contents">
            {stack.map((item) => (
              <li
                key={item}
                className="rounded-pill border border-line px-3 py-1 font-mono text-xs"
              >
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="about" className={`${CONTAINER} grid scroll-mt-4 gap-4 py-16 md:grid-cols-3`}>
        <div className="rounded-card border border-line bg-surface p-6 md:col-span-2">
          <h2 className="font-sans text-xs tracking-widest text-textMuted uppercase">About me</h2>
          <p className="mt-4 font-display text-2xl font-bold">
            I turn messy ideas into fast, accessible products, from the database schema to the last
            pixel.
          </p>
          <p className="mt-4 text-textMuted">
            I care about software that works on an ordinary phone and an ordinary network, and about
            explaining it clearly enough that someone else can build it next.
          </p>
        </div>
        <div className="flex flex-col justify-end rounded-card border border-line bg-surface p-6">
          <p className="mb-auto text-xs tracking-widest text-textMuted uppercase">Based in</p>
          <p className="mt-8 font-display text-2xl font-bold">{site.city}</p>
          <p className="text-sm text-textMuted">Working remotely worldwide · WAT (UTC+1)</p>
        </div>
        <GitHubActivity />
        <div className="flex flex-col gap-4 rounded-card bg-violet p-6 text-bg md:col-span-3 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs font-bold tracking-widest uppercase">Now teaching at NexaTech</p>
            <p className="mt-2 font-display text-2xl font-bold">{cohort.title}</p>
            <p className="text-sm">
              {cohort.starts} · {cohort.seats}
            </p>
          </div>
          <Button asChild variant="secondary" className="shrink-0 border-bg bg-bg text-text">
            <Link href="/academy">See the courses</Link>
          </Button>
        </div>
      </section>

      <section id="work" className={`${CONTAINER} scroll-mt-4 py-12`}>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold tracking-widest text-lime uppercase">Selected work</p>
            <h2 className="mt-2 text-4xl font-bold">Projects I&apos;ve shipped</h2>
          </div>
          <Button asChild variant="secondary">
            <Link href="/projects">All projects</Link>
          </Button>
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {projects.slice(0, 3).map((project) => (
            <ProjectCard key={project.slug} project={project} />
          ))}
        </div>
      </section>

      <section id="academy" className={`${CONTAINER} scroll-mt-4 py-12`}>
        <div className="rounded-card border border-violetLine bg-violetBg p-6 md:p-10">
          <p className="text-xs font-bold tracking-widest text-violet uppercase">
            NexaTech Institute
          </p>
          <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="max-w-lg text-4xl font-bold">Learn the skills I use every day.</h2>
              <p className="mt-3 max-w-lg text-textSoft">
                Live classes inside the app, real projects for your portfolio, and a certificate
                employers can verify.
              </p>
            </div>
            <Button asChild>
              <Link href="/signup">Create a free account</Link>
            </Button>
          </div>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {courses.map((course) => (
              <article
                key={course.title}
                className="flex flex-col rounded-card border border-violetLine bg-violetSurface p-5"
              >
                <p className="flex gap-2 text-xs">
                  <span className="rounded-pill bg-violetLine px-2.5 py-1 font-semibold">
                    {course.format}
                  </span>
                  <span className="rounded-pill border border-violetLine px-2.5 py-1">
                    {course.level}
                  </span>
                </p>
                <h3 className="mt-4 text-lg font-bold">{course.title}</h3>
                <p className="mt-2 mb-4 text-sm text-textSoft">{course.summary}</p>
                <p className="mt-auto flex items-center justify-between border-t border-violetLine pt-4">
                  <span className="font-bold">{course.price}</span>
                  <span className="text-sm text-textSoft">{course.length}</span>
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className={`${CONTAINER} py-12`}>
        <p className="text-xs font-bold tracking-widest text-lime uppercase">How I can help</p>
        <h2 className="mt-2 text-4xl font-bold">Services</h2>
        <ol className="mt-8 grid divide-y divide-line border-t border-line md:grid-cols-3 md:divide-x md:divide-y-0">
          {services.map((service, i) => (
            <li key={service.title} className="py-6 md:px-6 md:first:pl-0">
              <p className="font-mono text-xs text-lime">0{i + 1}</p>
              <h3 className="mt-3 text-lg font-bold">{service.title}</h3>
              <p className="mt-2 text-sm text-textMuted">{service.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-label="Testimonials" className={`${CONTAINER} grid gap-4 py-12 md:grid-cols-2`}>
        {testimonials.map((item) => (
          <figure key={item.name} className="rounded-card border border-line bg-surface p-6">
            <span
              aria-hidden
              className={`font-display text-6xl leading-none ${item.accent === 'lime' ? 'text-lime' : 'text-violet'}`}
            >
              “
            </span>
            <blockquote className="text-lg">{item.quote}</blockquote>
            <figcaption className="mt-5 flex items-center gap-3">
              <span
                aria-hidden
                className="flex size-10 items-center justify-center rounded-pill bg-violetSurface text-sm font-bold"
              >
                {item.name
                  .split(' ')
                  .map((part) => part[0])
                  .join('')}
              </span>
              <span className="text-sm">
                <span className="block font-bold">{item.name}</span>
                <span className="text-textMuted">{item.role}</span>
              </span>
            </figcaption>
          </figure>
        ))}
      </section>

      <section id="writing" className={`${CONTAINER} scroll-mt-4 py-12`}>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-4xl font-bold">Writing</h2>
          <Button asChild variant="secondary">
            <Link href="/blog">All posts</Link>
          </Button>
        </div>
        <ul className="mt-6 border-t border-line">
          {posts.slice(0, 3).map((post) => (
            <li key={post.slug} className="border-b border-line">
              <Link
                href={`/blog/${post.slug}`}
                className="flex min-h-16 flex-wrap items-center gap-3 py-5 hover:text-lime"
              >
                <h3 className="mr-auto text-lg font-bold">{post.title}</h3>
                <span className="rounded-pill border border-line px-3 py-1 font-mono text-xs">
                  {post.tag}
                </span>
                <time dateTime={post.date} className="text-xs text-textMuted">
                  {formatDate(post.date)}
                </time>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section id="contact" className={`${CONTAINER} scroll-mt-4 py-12`}>
        <div className="flex flex-col gap-6 rounded-card bg-lime p-8 text-bg md:flex-row md:items-center md:justify-between md:p-10">
          <div>
            <h2 className="text-4xl font-bold">Have a project in mind?</h2>
            <p className="mt-3">Tell me about it. I reply within 24 hours.</p>
          </div>
          <Button asChild variant="secondary" className="shrink-0 border-bg bg-bg text-text">
            <a href={contactHref}>Start a project</a>
          </Button>
        </div>
      </section>
    </>
  );
}
