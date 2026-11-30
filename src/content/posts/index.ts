import type { ComponentType } from 'react';

import { baseLocale } from '@/paraglide/runtime.js';

/**
 * Local blog posts written as MDX files in this directory.
 * File naming: `<slug>.<locale>.mdx` (falls back to the base locale).
 * Register every local post slug here — it drives loading and the sitemap.
 *
 * This module is isomorphic (safe in client bundles). Database posts are
 * fetched through the server functions in ./server.ts and merged with the
 * local posts via the pure helpers below.
 *
 * Local MDX slugs registered for the blog list, detail loader and sitemap.
 */
export const BLOG_POST_SLUGS: readonly string[] = [
  'higgsfield-genjutsu-alternative',
  'motion-transfer-vs-object-swap',
  'how-to-make-bulin-47-ai-video',
  'how-to-make-rumpelstiltskin-ai-video',
  'how-to-make-burning-bridges-ai-video',
  'how-to-make-unforgettable-ai-car-video',
  'how-to-make-closing-door-prank-ai-video',
  'how-to-make-huss-huss-huss-ai-video',
];

export type BlogPostMeta = {
  title: string;
  description: string;
  created_at: string;
  author_name?: string;
  author_image?: string;
  image?: string;
  seo_title?: string;
  faq?: { question: string; answer: string }[];
};

type PostModule = {
  default: ComponentType;
  meta: BlogPostMeta;
};

export type BlogPost = {
  slug: string;
  title: string;
  description: string;
  image?: string;
  /** ISO date string — serializable across loader/server-fn boundaries */
  createdAt: string;
  authorName?: string;
  authorImage?: string;
  source: 'local' | 'db';
  seoTitle?: string;
  faq?: { question: string; answer: string }[];
};

export type BlogPostDetail = BlogPost & {
  /** Raw markdown — set for database posts */
  content?: string;
};

// Eagerly bundle the local MDX posts (small markdown files), mirroring the
// static-pages pattern. Keys are absolute from the project root.
const postModules = import.meta.glob<PostModule>('/src/content/posts/*.mdx', {
  eager: true,
});

export function loadLocalPost(slug: string, locale: string): PostModule | null {
  if (!BLOG_POST_SLUGS.includes(slug)) {
    return null;
  }
  return (
    postModules[`/src/content/posts/${slug}.${locale}.mdx`] ??
    postModules[`/src/content/posts/${slug}.${baseLocale}.mdx`] ??
    null
  );
}

export function localPostToItem(slug: string, meta: BlogPostMeta): BlogPost {
  return {
    slug,
    title: meta.title,
    description: meta.description,
    image: meta.image,
    createdAt: new Date(meta.created_at).toISOString(),
    authorName: meta.author_name,
    authorImage: meta.author_image,
    source: 'local',
    seoTitle: meta.seo_title,
    faq: meta.faq,
  };
}

export function getLocalPosts(locale: string): BlogPost[] {
  return BLOG_POST_SLUGS.map((slug) => ({
    slug: slug as string,
    mod: loadLocalPost(slug, locale),
  }))
    .filter((m): m is { slug: string; mod: PostModule } => m.mod !== null)
    .map(({ slug, mod }) => localPostToItem(slug, mod.meta));
}

/** Locales that have a real MDX file for this slug (no fallback). */
export function getLocalPostLocales(slug: string): string[] {
  if (!BLOG_POST_SLUGS.includes(slug)) {
    return [];
  }
  const prefix = `/src/content/posts/${slug}.`;
  const found: string[] = [];
  for (const key of Object.keys(postModules)) {
    if (!key.startsWith(prefix) || !key.endsWith('.mdx')) continue;
    const locale = key.slice(prefix.length, -'.mdx'.length);
    if (locale) found.push(locale);
  }
  return found;
}

/**
 * Merge database posts with local MDX posts, deduped by slug
 * (database wins), newest first.
 */
export function mergePosts(
  dbPosts: BlogPost[],
  localPosts: BlogPost[],
  options: { limit?: number } = {}
): BlogPost[] {
  const dbSlugs = new Set(dbPosts.map((p) => p.slug));
  const merged = [
    ...dbPosts,
    ...localPosts.filter((p) => !dbSlugs.has(p.slug)),
  ].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  return options.limit ? merged.slice(0, options.limit) : merged;
}

const DATE_LOCALES: Record<string, string> = {
  en: 'en-US',
  ja: 'ja-JP',
  ko: 'ko-KR',
};

export function formatPostDate(dateIso: string, locale: string): string {
  return new Intl.DateTimeFormat(DATE_LOCALES[locale] ?? 'en-US', {
    year: 'numeric',
    month: locale === 'en' ? 'short' : 'long',
    day: 'numeric',
  }).format(new Date(dateIso));
}
