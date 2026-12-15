import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { PostBody } from '@/components/portfolio/PostBody';
import { Button } from '@/components/ui/Button';
import { env } from '@/lib/env';
import { findPost, formatDate, posts, readingMinutes } from '@/lib/posts';
import { site } from '@/lib/site';

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return posts.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = findPost((await params).slug);
  if (!post) return {};
  return {
    title: post.title,
    description: post.summary,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      type: 'article',
      title: post.title,
      description: post.summary,
      publishedTime: post.date,
      authors: [site.name],
    },
  };
}

export default async function PostPage({ params }: Props) {
  const post = findPost((await params).slug);
  if (!post) notFound();

  const others = posts.filter((item) => item.slug !== post.slug).slice(0, 2);
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.summary,
    datePublished: post.date,
    author: { '@type': 'Person', name: site.name },
    mainEntityOfPage: `${env.siteUrl}/blog/${post.slug}`,
  };

  return (
    <article className="mx-auto max-w-[820px] px-4 py-12 md:py-16">
      <script
        type="application/ld+json"
        // "<" is escaped so no post text can close the script tag.
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, '\\u003c'),
        }}
      />
      <Link
        href="/blog"
        className="inline-flex min-h-11 items-center text-sm text-textMuted hover:text-text"
      >
        ← All posts
      </Link>

      <header className="mt-4">
        <p className="flex flex-wrap items-center gap-3 text-sm text-textMuted">
          <Link
            href={`/blog?tag=${encodeURIComponent(post.tag)}`}
            className="rounded-pill border border-line px-3 py-1 font-mono text-xs text-textSoft hover:border-lineStrong"
          >
            {post.tag}
          </Link>
          <time dateTime={post.date}>{formatDate(post.date)}</time>
          <span aria-hidden>·</span>
          <span>{readingMinutes(post)} min read</span>
        </p>
        <h1 className="mt-5 text-4xl font-bold break-words sm:text-5xl md:text-6xl">
          {post.title}
        </h1>
        <p className="mt-5 text-xl text-textMuted">{post.summary}</p>
        <p className="mt-6 text-sm text-textMuted">
          By <span className="font-semibold text-text">{site.name}</span>
        </p>
      </header>

      <hr className="my-10 border-line" />
      <PostBody blocks={post.body} />

      <aside className="mt-16 rounded-card border border-violetLine bg-violetBg p-6 md:p-8">
        <h2 className="text-2xl font-bold">Learn how I build things like this</h2>
        <p className="mt-2 text-textSoft">
          The projects I write about become lessons at NexaTech Institute.
        </p>
        <Button asChild variant="academy" className="mt-5">
          <Link href="/#academy">See the courses</Link>
        </Button>
      </aside>

      {others.length > 0 && (
        <section aria-labelledby="more-posts" className="mt-16">
          <h2 id="more-posts" className="text-2xl font-bold">
            Keep reading
          </h2>
          <ul className="mt-4 border-t border-line">
            {others.map((item) => (
              <li key={item.slug} className="border-b border-line">
                <Link
                  href={`/blog/${item.slug}`}
                  className="flex min-h-16 items-center justify-between gap-4 py-4 hover:text-lime"
                >
                  <span className="font-display text-lg font-bold">{item.title}</span>
                  <span aria-hidden>→</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
