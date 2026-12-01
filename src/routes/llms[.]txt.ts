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
    path: '/wassup-in-a-minute-ai',
    title: 'Wassup in a Minute AI Video',
    description:
      '1–3 photo hillside sway AI video generator (sparse left/center/right slots, fixed outdoor template)',
  },
  {
    path: '/in-this-town-ai-video',
    title: 'In This Town AI Video Generator',
    description:
      '1–2 photo In This Town / Huss Huss Huss generator: Solo station or Duo studio fixed vertical templates.',
  },
  {
    path: '/chipmunks-dance',
    title: 'Chipmunks Dance',
    description:
      '2026 guide to the three-person Chipmunks Dance TikTok trend, steps, song, costumes, and three-photo AI video',
  },
  {
    path: '/tiny-desk-ai',
    title: 'Tiny Desk AI Video Generator',
    description:
      '1–5 photo Outstanding Tiny Desk concert AI video generator (cast swap, fixed desk template)',
  },
  {
    path: '/coldplay-kiss-cam',
    title: 'Coldplay Kiss Cam AI Video',
    description:
      'Two-photo stadium kiss-cam AI video generator (fixed circular overlay template)',
  },
  {
    path: '/a2o-lite-ai',
    title: 'A2O LITE AI Video Generator',
    description:
      'Two-photo A2O LITE NEON-style AI dance video generator (fixed duo template)',
  },
  {
    path: '/enzo-fernandez-ai',
    title: 'Enzo Fernandez AI Video',
    description:
      'One-photo stadium celebration AI video generator (fixed template)',
  },
  {
    path: '/flying-car-ai',
    title: 'Flying Car AI Video',
    description:
      'One-photo flying-car loop-ramp AI video generator (fixed template)',
  },
  {
    path: '/shan-shen-bu',
    title: 'Shan Shen Bu AI Video',
    description:
      'One-photo courtyard flash-step AI video generator (fixed template)',
  },
  {
    path: '/crazy-frog-ai',
    title: 'Crazy Frog AI Video',
    description: 'Two-photo Crazy Frog chase AI video generator',
  },
  {
    path: '/gas-station-dance-ai',
    title: 'Gas Station Dance AI Generator',
    description:
      'Three-photo gas station dance AI video generator (dance, selfie, car exit)',
  },
  {
    path: '/burning-bridges-ai',
    title: 'Burning Bridges AI',
    description:
      'One-photo Drake party-scene Burning Bridges AI video maker (fixed template)',
  },
  {
    path: '/gta-5-goodbye-ai-video',
    title: 'GTA 5 Goodbye AI Video',
    description:
      'One-photo GTA 5 goodbye AI video maker — 15 seconds, landscape 16:9 (fixed template)',
  },
  {
    path: '/say-it-right-ai',
    title: 'Say It Right AI',
    description:
      'One-photo Say It Right trio dance AI video maker (fixed template, 9:16)',
  },
  {
    path: '/deck-the-halls-dance-ai',
    title: 'Deck the Halls Dance AI',
    description:
      'Solo (1 photo, night parking lot) or Duo (2 photos, kitchen) Deck the Halls Dance Christmas AI video maker (9:16)',
  },
  {
    path: '/can-i-ride-dance-ai',
    title: 'Can I Ride Dance AI',
    description:
      'Solo (1 photo, hallway) or Duo (2 photos, parking lot) Can I Ride Dance AI video maker (9:16)',
  },
  {
    path: '/jatayu-video-prompt',
    title: 'Jatayu Video Prompt',
    description:
      'Free copy-paste Jatayu Video Prompt for Google Flow, Edits and CapCut',
  },
  {
    path: '/kairo-bad-times',
    title: 'Kairo Bad Times AI Video',
    description: 'One-photo Kairo Bad Times motion-template AI video generator',
  },
  {
    path: '/smalltown-boy-dance',
    title: 'Smalltown Boy Dance',
    description:
      '2026 guide to the Smalltown Boy TikTok dance trend, step-by-step moves, CapCut and AI dual-dancer video',
  },
  {
    path: '/ai-zombie-hug',
    title: 'AI Zombie Hug',
    description: 'Motion-transfer Zombie Hug AI video generator',
  },
  {
    path: '/day-of-the-dead-ai-video',
    title: 'Day of the Dead AI Video',
    description:
      'One-photo Day of the Dead (Día de los Muertos) sugar-skull AI video generator',
  },
  {
    path: '/ai-rumpelstiltskin',
    title: 'Rumpelstiltskin AI Video',
    description: 'One-photo Rumpelstiltskin tiptoe AI video generator',
  },
  { path: '/blog', title: 'Blog', description: 'Blog posts and articles' },
];

export const Route = createFileRoute('/llms.txt')({
  server: {
    handlers: {
      GET: async () => {
        const { app_url, app_name, app_description } = envConfigs;

        let posts = getLocalPosts(baseLocale);
        try {
          const { listPublishedArticles } =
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
        } catch {
          // Database unreachable — local posts still listed.
        }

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

        if (posts.length > 0) {
          lines.push('', '## Blog Posts', '');
          for (const post of posts) {
            lines.push(
              `- [${post.title}](${app_url}/blog/${post.slug}): ${post.description}`
            );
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
