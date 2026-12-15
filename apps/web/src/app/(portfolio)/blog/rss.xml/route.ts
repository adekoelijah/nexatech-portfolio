import { env } from '@/lib/env';
import { posts } from '@/lib/posts';
import { site } from '@/lib/site';

const escapeXml = (text: string) => text.replace(/[<>&'"]/g, (char) => `&#${char.charCodeAt(0)};`);

export const dynamic = 'force-static';

export function GET() {
  const items = posts
    .map(
      (post) => `    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${env.siteUrl}/blog/${post.slug}</link>
      <guid isPermaLink="true">${env.siteUrl}/blog/${post.slug}</guid>
      <pubDate>${new Date(`${post.date}T00:00:00Z`).toUTCString()}</pubDate>
      <category>${escapeXml(post.tag)}</category>
      <description>${escapeXml(post.summary)}</description>
    </item>`,
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>${escapeXml(site.name)}: Writing</title>
    <link>${env.siteUrl}/blog</link>
    <description>Notes on building web apps.</description>
${items}
  </channel>
</rss>
`;

  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
}
