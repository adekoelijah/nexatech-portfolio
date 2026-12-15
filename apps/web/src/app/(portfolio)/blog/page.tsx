import type { Metadata } from 'next';
import Link from 'next/link';

import { formatDate, postTags, posts, readingMinutes } from '@/lib/posts';
import { cn } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'Blog',
  description:
    'Notes on building web apps: databases, product decisions and the code behind my projects.',
  alternates: { types: { 'application/rss+xml': '/blog/rss.xml' } },
};

type Props = { searchParams: Promise<{ tag?: string | string[] }> };

export default async function BlogPage({ searchParams }: Props) {
  const { tag } = await searchParams;
  // An unknown or repeated ?tag= falls back to showing everything.
  const active = typeof tag === 'string' && postTags.includes(tag) ? tag : undefined;
  const visible = active ? posts.filter((post) => post.tag === active) : posts;

  return (
    <div className="mx-auto max-w-6xl px-4 py-16 md:py-24">
      <p className="text-xs font-bold tracking-widest text-lime uppercase">Blog</p>
      <h1 className="mt-3 text-6xl font-bold md:text-7xl">Writing</h1>
      <p className="mt-4 max-w-xl text-lg text-textSoft">
        Notes on building web apps: the decisions behind my projects, with the code to go with them.
      </p>

      <nav aria-label="Filter posts by topic" className="mt-8 flex flex-wrap gap-2">
        {[undefined, ...postTags].map((item) => (
          <Link
            key={item ?? 'All'}
            href={item ? `/blog?tag=${encodeURIComponent(item)}` : '/blog'}
            aria-current={item === active ? 'page' : undefined}
            className={cn(
              'inline-flex min-h-11 items-center rounded-pill border px-4 text-sm font-medium',
              item === active
                ? 'border-lime bg-lime text-bg'
                : 'border-line text-textSoft hover:border-lineStrong',
            )}
          >
            {item ?? 'All'}
          </Link>
        ))}
      </nav>

      <ul className="mt-10 border-t border-line">
        {visible.map((post) => (
          <li key={post.slug} className="border-b border-line">
            <article className="relative grid gap-3 py-8 transition-colors hover:bg-surface/50 md:grid-cols-[1fr_auto] md:items-center md:gap-8 md:px-4">
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-3 text-sm text-textMuted">
                  <span className="rounded-pill border border-line px-3 py-1 font-mono text-xs text-textSoft">
                    {post.tag}
                  </span>
                  <time dateTime={post.date}>{formatDate(post.date)}</time>
                  <span aria-hidden>·</span>
                  <span>{readingMinutes(post)} min read</span>
                </p>
                <h2 className="mt-3 text-2xl font-bold md:text-3xl">
                  {/* The pseudo-element stretches the link over the whole row. */}
                  <Link href={`/blog/${post.slug}`} className="after:absolute after:inset-0">
                    {post.title}
                  </Link>
                </h2>
                <p className="mt-2 max-w-2xl text-textMuted">{post.summary}</p>
              </div>
              <span aria-hidden className="hidden text-2xl text-lime md:block">
                →
              </span>
            </article>
          </li>
        ))}
      </ul>

      {visible.length === 0 && (
        <p className="mt-8 rounded-card border border-dashed border-lineStrong p-8 text-textMuted">
          No posts about {active} yet.
        </p>
      )}

      <p className="mt-10 text-sm text-textMuted">
        Prefer a feed reader?{' '}
        <a href="/blog/rss.xml" className="text-lime underline underline-offset-4">
          Subscribe with RSS
        </a>
        .
      </p>
    </div>
  );
}
