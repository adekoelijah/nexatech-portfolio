import type { MetadataRoute } from 'next';

import { env } from '@/lib/env';
import { posts } from '@/lib/posts';
import { projects } from '@/lib/projects';

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    '',
    '/academy',
    '/about',
    '/contact',
    '/blog',
    ...posts.map((post) => `/blog/${post.slug}`),
    '/projects',
    ...projects.map((project) => `/projects/${project.slug}`),
  ];
  return paths.map((path) => ({ url: `${env.siteUrl}${path}` }));
}
