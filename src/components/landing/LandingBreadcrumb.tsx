import { Link } from '@/core/i18n/navigation';
import { cn } from '@/lib/cn';
import { absoluteUrl } from '@/lib/seo';
import { m } from '@/paraglide/messages.js';
import { AI_VIDEO_TEMPLATES_PATH } from '@/components/landing/ai-video-templates-content';

type LandingBreadcrumbTone = 'dark' | 'light';

type LandingBreadcrumbProps = {
  currentLabel: string;
  /**
   * - `templates-index`: Home › AI Video Templates
   * - `templates-child`: Home › Templates › current
   * - `tool`: Home › current
   */
  variant?: 'templates-index' | 'templates-child' | 'tool';
  tone?: LandingBreadcrumbTone;
  className?: string;
};

/** English SEO labels — directory page is en-only for now. */
const CRUMB_TEMPLATES_SHORT = 'Templates';
const CRUMB_TEMPLATES_FULL = 'AI Video Templates';

const toneClasses: Record<
  LandingBreadcrumbTone,
  { link: string; current: string; sep: string }
> = {
  dark: {
    link: 'text-white/40 hover:text-white/65',
    current: 'text-white/55',
    sep: 'text-white/25',
  },
  light: {
    link: 'text-muted-foreground hover:text-foreground',
    current: 'text-foreground/70',
    sep: 'text-muted-foreground/50',
  },
};

export function LandingBreadcrumb({
  currentLabel,
  variant = 'templates-child',
  tone = 'dark',
  className,
}: LandingBreadcrumbProps) {
  const colors = toneClasses[tone];

  return (
    <nav
      aria-label="Breadcrumb"
      className={cn(
        'mb-5 flex w-full flex-wrap items-center justify-start gap-1.5 text-left text-xs',
        className
      )}
    >
      <Link href="/" className={colors.link}>
        {m['common.systems.home']()}
      </Link>
      <span aria-hidden className={colors.sep}>
        ›
      </span>
      {variant === 'templates-index' ? (
        <span className={colors.current}>{CRUMB_TEMPLATES_FULL}</span>
      ) : variant === 'templates-child' ? (
        <>
          <Link href={AI_VIDEO_TEMPLATES_PATH} className={colors.link}>
            {CRUMB_TEMPLATES_SHORT}
          </Link>
          <span aria-hidden className={colors.sep}>
            ›
          </span>
          <span className={cn(colors.current, 'line-clamp-1')}>
            {currentLabel}
          </span>
        </>
      ) : (
        <span className={cn(colors.current, 'line-clamp-1')}>
          {currentLabel}
        </span>
      )}
    </nav>
  );
}

export function landingBreadcrumbJsonLd(opts: {
  canonical: string;
  pageName: string;
  variant?: 'templates-index' | 'templates-child' | 'tool';
}) {
  const variant = opts.variant ?? 'templates-child';
  const home = {
    '@type': 'ListItem' as const,
    position: 1,
    name: 'Home',
    item: absoluteUrl('/'),
  };

  if (variant === 'tool') {
    return {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        home,
        {
          '@type': 'ListItem',
          position: 2,
          name: opts.pageName,
          item: opts.canonical,
        },
      ],
    };
  }

  if (variant === 'templates-index') {
    return {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        home,
        {
          '@type': 'ListItem',
          position: 2,
          name: 'AI Video Templates',
          item: opts.canonical,
        },
      ],
    };
  }

  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      home,
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Templates',
        item: absoluteUrl(AI_VIDEO_TEMPLATES_PATH),
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: opts.pageName,
        item: opts.canonical,
      },
    ],
  };
}
