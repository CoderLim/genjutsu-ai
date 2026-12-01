import type { SVGProps } from 'react';
import { Github, Mail } from 'lucide-react';

import { Link } from '@/core/i18n/navigation';
import { envConfigs } from '@/config';
import { localeNames } from '@/config/locale';
import { cn } from '@/lib/cn';
import { m } from '@/paraglide/messages.js';
import { locales, localizeHref } from '@/paraglide/runtime.js';
import { RaphaelLogo } from '@/components/icons';
import { FOOTER_COLUMNS } from '@/components/landing/content';

function translatedFooterText(value: string) {
  switch (value) {
    case 'About':
      return m['site.footer.about']();
    case 'Tools':
      return m['site.footer.tools']();
    case 'More Tools':
      return m['site.footer.more_tools']();
    case 'Languages':
      return m['site.footer.languages']();
    case 'Features':
      return m['site.footer.features']();
    case 'Pricing':
      return m['site.header.pricing']();
    case 'Blog':
      return m['site.header.blog']();
    case 'Partners':
      return m['site.footer.partners']();
    case 'Person Remover':
      return m['site.footer.personremover']();
    case 'Video Text Remover':
      return m['site.footer.videotextremover']();
    default:
      return value; // Brand/product labels are intentionally retained.
  }
}

const GITHUB_REPO_URL = 'https://github.com/limbuilder/genjutsu-ai';
const X_PROFILE_URL = 'https://x.com/limbuilder';

const socialIconClassName =
  'text-muted-foreground hover:text-foreground inline-flex size-9 items-center justify-center rounded-md transition-colors';

function XIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z" />
    </svg>
  );
}

const isExternalHref = (href: string) => /^https?:\/\//.test(href);

function FooterLink({
  href,
  label,
  badge,
}: {
  href: string;
  label: string;
  badge?: string;
}) {
  const className =
    'inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground';

  const content = (
    <>
      <span>{label}</span>
      {badge ? (
        <span className="bg-primary/20 text-primary rounded px-1 py-px text-[10px] font-semibold">
          {badge}
        </span>
      ) : null}
    </>
  );

  if (isExternalHref(href)) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={className}
      >
        {content}
      </a>
    );
  }

  return (
    <Link href={href} className={className}>
      {content}
    </Link>
  );
}

export function SiteFooter() {
  return (
    <section
      id="footer"
      className="bg-background text-foreground border-border border-t py-16"
    >
      <div className="mx-auto max-w-7xl px-8">
        <footer>
          <div className="flex flex-col items-center justify-between gap-10 text-center lg:flex-row lg:items-start lg:text-left">
            <div className="flex max-w-96 shrink flex-col items-center justify-between gap-6 lg:items-start">
              <div>
                <Link
                  href="/"
                  aria-label="Genjutsu AI home"
                  className="flex items-center justify-center gap-2 lg:justify-start"
                >
                  <RaphaelLogo size={44} className="h-11 w-11" />
                  <span className="text-foreground text-3xl font-semibold">
                    {envConfigs.app_name}
                  </span>
                </Link>
                <p className="text-md text-muted-foreground mt-6">
                  {m['site.footer.description']()}
                </p>
                <div className="mt-5 flex items-center gap-1">
                  <a
                    href={X_PROFILE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Genjutsu AI on X"
                    title="X"
                    className={socialIconClassName}
                  >
                    <XIcon className="size-5" />
                  </a>
                  <a
                    href={`mailto:${envConfigs.app_support_email}`}
                    aria-label={`Email ${envConfigs.app_support_email}`}
                    title={envConfigs.app_support_email}
                    className={socialIconClassName}
                  >
                    <Mail className="size-5" />
                  </a>
                  <a
                    href={GITHUB_REPO_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Genjutsu AI on GitHub"
                    title="GitHub"
                    className={socialIconClassName}
                  >
                    <Github className="size-5" />
                  </a>
                </div>
              </div>
            </div>

            <div className="grid w-full max-w-4xl grid-cols-2 gap-8 sm:grid-cols-4">
              {FOOTER_COLUMNS.flatMap((column) => {
                const columnNode = (
                  <div key={column.title}>
                    <p className="text-foreground mb-6 font-bold">
                      {translatedFooterText(column.title)}
                    </p>
                    <ul className="space-y-3">
                      {column.links.map((link) => (
                        <li key={link.label}>
                          <FooterLink
                            href={link.href}
                            label={translatedFooterText(link.label)}
                            badge={link.badge}
                          />
                        </li>
                      ))}
                    </ul>
                  </div>
                );

                if (column.title !== 'Tools') {
                  return [columnNode];
                }

                // Languages sits immediately to the right of Tools.
                // Use plain <a> + localizeHref so cross-locale URLs are not
                // re-prefixed by the locale-aware Link rewrite.
                return [
                  columnNode,
                  <div key="languages">
                    <p className="text-foreground mb-6 font-bold">
                      {translatedFooterText('Languages')}
                    </p>
                    <ul className="space-y-3">
                      {locales.map((loc) => (
                        <li key={loc}>
                          <a
                            href={localizeHref('/', { locale: loc })}
                            hrefLang={loc}
                            className="text-muted-foreground hover:text-foreground text-sm transition-colors"
                          >
                            {localeNames[loc] || loc}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>,
                ];
              })}
            </div>
          </div>

          <div
            className={cn(
              'border-border mt-8 flex flex-col justify-between gap-4 border-t pt-8',
              'text-muted-foreground text-center text-sm font-medium',
              'lg:flex-row lg:items-center lg:text-left'
            )}
          >
            <p>
              © 2026 • {envConfigs.app_name} {m['site.footer.copyright']()}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4 lg:justify-end">
              <a
                href={`mailto:${envConfigs.app_support_email}`}
                className="hover:text-foreground transition-colors"
              >
                {envConfigs.app_support_email}
              </a>
              <Link
                href="/privacy-policy"
                className="hover:text-foreground transition-colors"
              >
                {m['site.footer.privacy']()}
              </Link>
              <Link
                href="/terms-of-service"
                className="hover:text-foreground transition-colors"
              >
                {m['site.footer.terms']()}
              </Link>
              <Link
                href="/refund-policy"
                className="hover:text-foreground transition-colors"
              >
                {m['site.footer.refund']()}
              </Link>
            </div>
          </div>

          <div className="border-border mt-6 flex flex-wrap items-center justify-center gap-4 border-t pt-6">
            <a
              href="https://submito.net"
              target="_blank"
              rel="noopener noreferrer"
              title="Listed on Submito"
            >
              <img
                src="https://submito.net/badge/listed-light.svg"
                alt="Listed on Submito"
                loading="lazy"
                decoding="async"
                className="h-[27px] w-auto"
              />
            </a>
            <a
              href="https://findly.tools/genjutsu-ai?utm_source=genjutsu-ai"
              target="_blank"
              rel="noopener noreferrer"
            >
              <img
                src="https://findly.tools/badges/findly-tools-badge-light.svg"
                alt="Featured on Findly.tools"
                width={175}
                height={55}
                loading="lazy"
                decoding="async"
                className="h-[27px] w-auto"
              />
            </a>
            <a
              href="https://goodaitools.com/ai/genjutsuai"
              target="_blank"
              rel="noopener noreferrer"
            >
              <img
                src="https://goodaitools.com/assets/images/badge.png"
                alt="Good AI Tools"
                height={54}
                loading="lazy"
                decoding="async"
                className="h-[27px] w-auto"
              />
            </a>
            <a
              href="https://openhunts.com"
              target="_blank"
              rel="noopener noreferrer"
              title="OpenHunts Club"
            >
              <img
                src="https://cdn.openhunts.com/badges/club.webp"
                alt="OpenHunts Club Member"
                width={486}
                height={105}
                loading="lazy"
                decoding="async"
                className="h-[27px] w-auto"
              />
            </a>
            <a
              href="https://toolrain.com/item/genjutsu-ai"
              target="_blank"
              rel="noopener noreferrer"
            >
              <img
                src="https://toolrain.com/badges/badge-listed-light.svg"
                alt="Listed on ToolRain"
                loading="lazy"
                decoding="async"
                className="h-[27px] w-auto"
              />
            </a>
            <a
              href="https://deeplaunch.io"
              target="_blank"
              rel="noopener noreferrer"
            >
              <img
                src="https://deeplaunch.io/badge/badge_dark.svg"
                alt="Featured on DeepLaunch.io"
                width={200}
                height={54}
                loading="lazy"
                decoding="async"
                className="h-[27px] w-auto"
              />
            </a>
            <a
              href="https://agentlocker.ai/agent/genjutsu-ai-2"
              target="_blank"
              rel="noopener noreferrer"
            >
              <img
                src="https://agentlocker.ai/static/img/badges/agentlocker-badge-dark.png"
                alt="Listed on AgentLocker — Genjutsu AI"
                loading="lazy"
                decoding="async"
                className="h-[27px] w-auto"
              />
            </a>
            <a
              href="https://dofollow.tools"
              target="_blank"
              rel="noopener noreferrer"
            >
              <img
                src="https://dofollow.tools/badge/badge_dark.svg"
                alt="Featured on Dofollow.Tools"
                width={200}
                height={54}
                loading="lazy"
                decoding="async"
                className="h-[27px] w-auto"
              />
            </a>
            <a
              href="https://neeed.directory/products/genjutsu-ai-2?utm_source=genjutsu-ai-2"
              target="_blank"
              rel="noopener"
            >
              <img
                src="https://neeed.directory/badges/neeed-badge-light.svg"
                alt="Featured on neeed.directory"
                width={139}
                height={44}
                loading="lazy"
                decoding="async"
                className="h-[27px] w-auto"
              />
            </a>
            <a
              href="https://newtool.site/item/genjutsu-ai-genjutsuainet"
              target="_blank"
              rel="noopener noreferrer"
            >
              <img
                src="https://newtool.site/badges/newtool-light.svg"
                alt="Featured on NewTool.site"
                width={210}
                height={54}
                loading="lazy"
                decoding="async"
                className="h-[27px] w-auto"
              />
            </a>
            <a
              href="https://turbo0.com/item/genjutsu-ai"
              target="_blank"
              rel="noopener noreferrer"
            >
              <img
                src="https://img.turbo0.com/badge-listed-light.svg"
                alt="Listed on Turbo0"
                width={162}
                height={54}
                loading="lazy"
                decoding="async"
                className="h-[27px] w-auto"
              />
            </a>
            <a href="https://fazier.com" target="_blank" rel="noopener">
              <img
                src="https://fazier.com/api/v1/public/badges/launch_badges.svg?badge_type=launched&theme=light"
                alt="Launched on Fazier"
                width={120}
                height={51}
                loading="lazy"
                decoding="async"
                className="h-[27px] w-auto"
              />
            </a>
            <a
              href="https://bestsky.tools?utm_source=badge"
              target="_blank"
              rel="noopener"
            >
              <img
                src="https://assets.bestsky.tools/badges/featured-light.svg"
                alt="Featured on BestskyTools"
                width={150}
                height={48}
                loading="lazy"
                decoding="async"
                className="h-[27px] w-auto"
              />
            </a>
          </div>
        </footer>
      </div>
    </section>
  );
}
