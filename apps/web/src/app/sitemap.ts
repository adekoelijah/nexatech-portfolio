import type { MetadataRoute } from 'next';

import { env } from '@/lib/env';
import { projects } from '@/lib/projects';

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    '',
    '/about',
    '/contact',
    '/projects',
    ...projects.map((project) => `/projects/${project.slug}`),
  ];
  return paths.map((path) => ({ url: `${env.siteUrl}${path}` }));
}
