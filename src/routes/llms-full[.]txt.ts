import { createFileRoute } from '@tanstack/react-router';

import { envConfigs } from '@/config';
import { baseLocale } from '@/paraglide/runtime.js';
import { getLocalPosts, mergePosts } from '@/content/posts';

const STATIC_PAGES: { path: string; title: string; description: string }[] = [
  { path: '', title: 'Home', description: 'Landing page' },
  {
    path: '/pricing',
    title: 'Pricing',
    description:
      'One-time Genjutsu credit packs. Credit costs vary by AI video tool, duration, resolution, and settings; see required credits before you generate.',
  },
  {
    path: '/ai-video-templates',
    title: 'AI Video Templates',
    description:
      'Directory of Genjutsu AI video templates: fixed trend scenes, photo swap, credits-based generation',
  },
  {
    path: '/hotel-lobby-ai',
    title: 'Hotel Lobby AI Video Generator',
    description: 'Preset two-photo Hotel Lobby AI video generator',
  },
  {
    path: '/58th-floor-ai-video',
    title: '58th Floor AI Video Generator',
    description: 'Preset 1–2 photo teal-studio 58th Floor AI video generator',
  },
  {
    path: '/bulin-47-ai',
    title: 'Bulin 47 AI Video',
    description: 'One-photo Bulin 47 freestyle AI video generator',
  },
  {
    path: '/bicep-heart-ai',
    title: 'Bicep Heart Trend AI Video',
    description:
      'One-photo Bicep Heart Trend AI video generator (Hotel Lobby preset, optional custom clip)',
  },
  {
    path: '/glow-stick-ai',
    title: 'Glow Stick AI Video',
    description: 'Three-photo glow-stick sync dance AI video generator',
  },
  {
    path: '/chipmunks-dance',
    title: 'Chipmunks Dance',
    description:
      '2026 guide to the three-person Chipmunks Dance TikTok trend, steps, song, costumes, and three-photo AI video',
  },
  {
    path: '/kairo-bad-times',
    title: 'Kairo Bad Times AI Video',
    description: 'One-photo Kairo Bad Times motion-template AI video generator',
  },
  {
    path: '/ai-rumpelstiltskin',
    title: 'Rumpelstiltskin AI Video',
    description: 'One-photo Rumpelstiltskin tiptoe AI video generator',
  },
  { path: '/blog', title: 'Blog', description: 'Blog posts and articles' },
];

export const Route = createFileRoute('/llms-full.txt')({
  server: {
    handlers: {
      GET: async () => {
        const { app_url, app_name, app_description } = envConfigs;

        const lines: string[] = [
          `# ${app_name}`,
          '',
          `> ${app_description}`,
          '',
          '## Pages',
          '',
          ...STATIC_PAGES.map(
            (p) => `- [${p.title}](${app_url}${p.path}): ${p.description}`
          ),
        ];

        let posts = getLocalPosts(baseLocale);
        try {
          const { listPublishedArticles, findPublishedBySlug } =
            await import('@/modules/posts/service');
          const rows = await listPublishedArticles().catch(() => []);
          const dbPosts = rows.map((row) => ({
            slug: row.slug,
            title: row.title || row.slug,
            description: row.description || '',
            createdAt: new Date(row.createdAt).toISOString(),
            source: 'db' as const,
          }));
          posts = mergePosts(dbPosts, posts);

          if (posts.length > 0) {
            lines.push('', '## Blog Posts', '');

            for (const post of posts) {
              lines.push(`### ${post.title}`, '');
              lines.push(`URL: ${app_url}/blog/${post.slug}`);
              if (post.description)
                lines.push(`Description: ${post.description}`);
              lines.push('');

              if (post.source === 'db') {
                const detail = await findPublishedBySlug(post.slug).catch(
                  () => null
                );
                if (detail?.content) {
                  lines.push(detail.content, '');
                }
              }

              lines.push('---', '');
            }
          }
        } catch {
          // Database unreachable — list local posts without content.
          if (posts.length > 0) {
            lines.push('', '## Blog Posts', '');
            for (const post of posts) {
              lines.push(`### ${post.title}`, '');
              lines.push(`URL: ${app_url}/blog/${post.slug}`);
              if (post.description)
                lines.push(`Description: ${post.description}`);
              lines.push('', '---', '');
            }
          }
        }

        lines.push('');

        return new Response(lines.join('\n'), {
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        });
      },
    },
  },
});
