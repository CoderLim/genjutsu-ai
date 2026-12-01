import { createFileRoute } from '@tanstack/react-router';

import { Link as LocaleLink } from '@/core/i18n/navigation';
import { absoluteUrl, localeLinks, socialMeta } from '@/lib/seo';
import { getLocale } from '@/paraglide/runtime.js';
import {
  AI_VIDEO_TEMPLATE_CARDS,
  AI_VIDEO_TEMPLATES_COMPARE_ROWS,
  AI_VIDEO_TEMPLATES_DESCRIPTION,
  AI_VIDEO_TEMPLATES_FAQS,
  AI_VIDEO_TEMPLATES_H1,
  AI_VIDEO_TEMPLATES_LEAD,
  AI_VIDEO_TEMPLATES_META_LINE,
  AI_VIDEO_TEMPLATES_PATH,
  AI_VIDEO_TEMPLATES_TITLE,
} from '@/components/landing/ai-video-templates-content';
import {
  LandingBreadcrumb,
  landingBreadcrumbJsonLd,
} from '@/components/landing/LandingBreadcrumb';
import { SiteFooter } from '@/components/landing/SiteFooter';
import { SiteHeader } from '@/components/landing/SiteHeader';
import { SeoJsonLd } from '@/components/seo-json-ld';

/** English-only editorial — do not advertise locale mirrors in sitemap. */
const SEO_LOCALES = ['en'] as const;
const OG_IMAGE = '/videos/hero-bg-poster.jpg';

function faqJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: AI_VIDEO_TEMPLATES_FAQS.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}

function itemListJsonLd(canonical: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'AI Video Templates',
    numberOfItems: AI_VIDEO_TEMPLATE_CARDS.length,
    itemListOrder: 'https://schema.org/ItemListOrderAscending',
    url: canonical,
    itemListElement: AI_VIDEO_TEMPLATE_CARDS.map((card, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: card.title,
      url: absoluteUrl(card.href),
    })),
  };
}

function sectionClassName() {
  return 'scroll-mt-24 border-t border-white/8 py-12 md:py-16';
}

function AiVideoTemplatesPage() {
  const canonical = absoluteUrl(AI_VIDEO_TEMPLATES_PATH);

  return (
    <div className="min-h-screen bg-[hsl(28_25%_9%)] text-[rgb(237,234,222)]">
      <SeoJsonLd
        value={landingBreadcrumbJsonLd({
          canonical,
          pageName: 'AI Video Templates',
          variant: 'templates-index',
        })}
      />
      <SeoJsonLd value={itemListJsonLd(canonical)} />
      <SeoJsonLd value={faqJsonLd()} />

      <div className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_18%,rgba(154,91,55,0.22),transparent_38%),linear-gradient(to_bottom,rgba(13,10,9,0.5),hsl(28_25%_9%)_78%)]" />
        </div>

        <div className="relative z-20">
          <SiteHeader />
        </div>

        <main className="relative z-10">
          <section className="mx-auto max-w-7xl px-4 pt-3 pb-8 text-left sm:pt-3 md:px-5">
            <LandingBreadcrumb
              variant="templates-index"
              currentLabel="AI Video Templates"
            />
            <h1 className="max-w-4xl text-[34px] leading-[1.08] font-bold tracking-[-1.4px] sm:text-[44px] md:text-[52px]">
              {AI_VIDEO_TEMPLATES_H1}
            </h1>
            <p className="mt-5 max-w-3xl text-base leading-7 text-white/62 sm:text-lg">
              {AI_VIDEO_TEMPLATES_LEAD}
            </p>
            <p className="mt-3 text-sm text-white/40">
              {AI_VIDEO_TEMPLATES_META_LINE}
            </p>
          </section>

          <section
            id="templates"
            className="mx-auto max-w-7xl scroll-mt-24 px-4 pb-12 md:px-5 md:pb-16"
            aria-labelledby="templates-directory-heading"
          >
            <h2
              id="templates-directory-heading"
              className="text-xs font-semibold tracking-[0.18em] text-[rgb(204,144,92)] uppercase"
            >
              Template directory
            </h2>
            <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {AI_VIDEO_TEMPLATE_CARDS.map((card) => (
                <li key={card.id}>
                  <LocaleLink
                    href={card.href}
                    className="group flex h-full flex-col overflow-hidden rounded-xl border border-white/10 bg-black/35 text-left transition hover:border-[rgba(204,144,92,0.45)] hover:bg-black/45"
                  >
                    <div className="aspect-video overflow-hidden bg-black/50">
                      <img
                        src={card.poster}
                        alt={`${card.title} template preview`}
                        width={1280}
                        height={720}
                        loading="lazy"
                        decoding="async"
                        className="size-full object-cover transition duration-300 group-hover:scale-[1.02]"
                      />
                    </div>
                    <div className="flex flex-1 flex-col gap-2 p-4">
                      <h3 className="text-base font-semibold tracking-tight text-[rgb(237,234,222)] group-hover:text-[rgb(220,155,99)]">
                        {card.title}
                      </h3>
                      <p className="flex-1 text-sm leading-6 text-white/58">
                        {card.description}
                      </p>
                      <p className="text-xs text-white/40">{card.facts}</p>
                    </div>
                  </LocaleLink>
                </li>
              ))}
            </ul>
          </section>

          <div className="mx-auto max-w-3xl px-4 md:px-5">
            <section className={sectionClassName()} id="what-is">
              <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                What Is an AI Video Template?
              </h2>
              <p className="mt-4 text-base leading-7 text-white/62">
                A video template fixes every variable except the person. The
                camera move, the subject positions and the clip length are
                already locked — most frames are 9:16, a few stay landscape; you
                supply the photo. That is why a template gives the same
                recognisable result every time, while a text prompt gives you a
                new scene each run. Under the hood this is motion transfer or
                object swap: the source motion stays, your identity replaces
                whoever was in it. Each template below also has its own page
                with step-by-step instructions, photo requirements, credit cost
                and a short FAQ — this page is the directory that indexes all of
                them.
              </p>
            </section>

            <section className={sectionClassName()} id="how-it-works">
              <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                How Templates Work
              </h2>
              <ol className="mt-4 list-decimal space-y-3 pl-5 text-base leading-7 text-white/62">
                <li>
                  <strong className="font-semibold text-white/80">
                    Pick a template.
                  </strong>{' '}
                  Open its page, or start from the generator on the homepage.
                </li>
                <li>
                  <strong className="font-semibold text-white/80">
                    Add your photo.
                  </strong>{' '}
                  One photo for Solo presets, two adults for Duo presets.
                  Full-body or knees-up shots with even light and a clean
                  background convert best.
                </li>
                <li>
                  <strong className="font-semibold text-white/80">
                    Generate and download.
                  </strong>{' '}
                  Choose 480p or 720p, check the credit estimate, then download
                  the MP4. Label it as AI-generated where required.
                </li>
              </ol>
            </section>

            <section className={sectionClassName()} id="core-templates">
              <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                Start With the Core Templates
              </h2>
              <p className="mt-4 text-base leading-7 text-white/62">
                These three are not trends — they are the engines behind every
                template below.
              </p>
              <ul className="mt-4 list-disc space-y-2 pl-5 text-base leading-7 text-white/62">
                <li>
                  <LocaleLink
                    href="/image-to-video"
                    className="text-[rgb(220,155,99)] underline-offset-2 hover:underline"
                  >
                    Image to Video
                  </LocaleLink>{' '}
                  — turn a single still into a moving shot with a motion prompt.
                </li>
                <li>
                  <LocaleLink
                    href="/video-face-swap"
                    className="text-[rgb(220,155,99)] underline-offset-2 hover:underline"
                  >
                    Video Face Swap
                  </LocaleLink>{' '}
                  — replace the subject in a clip you already have.
                </li>
                <li>
                  <LocaleLink
                    href="/genjutsu-prompts"
                    className="text-[rgb(220,155,99)] underline-offset-2 hover:underline"
                  >
                    Genjutsu Prompts
                  </LocaleLink>{' '}
                  — 16 working prompt examples for restyling a clip.
                </li>
              </ul>
            </section>

            <section className={sectionClassName()} id="trending-now">
              <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                Trending Video Templates Right Now
              </h2>
              <p className="mt-4 text-base leading-7 text-white/62">
                <LocaleLink
                  href="/hotel-lobby-ai"
                  className="text-[rgb(220,155,99)] underline-offset-2 hover:underline"
                >
                  Hotel Lobby AI
                </LocaleLink>{' '}
                — the hotel-lobby dance cut, rebuilt from one photo.{' '}
                <LocaleLink
                  href="/coldplay-kiss-cam"
                  className="text-[rgb(220,155,99)] underline-offset-2 hover:underline"
                >
                  Coldplay Kiss Cam
                </LocaleLink>{' '}
                — the jumbotron kiss-cam scene with one or two photos.{' '}
                <LocaleLink
                  href="/in-this-town-ai-video"
                  className="text-[rgb(220,155,99)] underline-offset-2 hover:underline"
                >
                  In This Town (Huss Huss Huss)
                </LocaleLink>{' '}
                — the studio Duo dance or the Solo station-platform version, one
                page, both presets.
              </p>
            </section>

            <section className={sectionClassName()} id="by-type">
              <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                Browse Templates by Trend Type
              </h2>
              <ul className="mt-4 space-y-3 text-base leading-7 text-white/62">
                <li>
                  <strong className="font-semibold text-white/80">
                    Dance &amp; music
                  </strong>{' '}
                  —{' '}
                  <LocaleLink
                    href="/gangnam-style-ai"
                    className="text-[rgb(220,155,99)] underline-offset-2 hover:underline"
                  >
                    Gangnam Style
                  </LocaleLink>{' '}
                  ·{' '}
                  <LocaleLink
                    href="/gas-station-dance-ai"
                    className="text-[rgb(220,155,99)] underline-offset-2 hover:underline"
                  >
                    Gas Station Dance
                  </LocaleLink>{' '}
                  ·{' '}
                  <LocaleLink
                    href="/smalltown-boy-dance"
                    className="text-[rgb(220,155,99)] underline-offset-2 hover:underline"
                  >
                    Smalltown Boy Dance
                  </LocaleLink>{' '}
                  ·{' '}
                  <LocaleLink
                    href="/a2o-lite-ai"
                    className="text-[rgb(220,155,99)] underline-offset-2 hover:underline"
                  >
                    A2O Lite
                  </LocaleLink>
                </li>
                <li>
                  <strong className="font-semibold text-white/80">
                    Memes &amp; reactions
                  </strong>{' '}
                  —{' '}
                  <LocaleLink
                    href="/crazy-frog-ai"
                    className="text-[rgb(220,155,99)] underline-offset-2 hover:underline"
                  >
                    Crazy Frog
                  </LocaleLink>{' '}
                  ·{' '}
                  <LocaleLink
                    href="/shan-shen-bu"
                    className="text-[rgb(220,155,99)] underline-offset-2 hover:underline"
                  >
                    Shan Shen Bu
                  </LocaleLink>{' '}
                  ·{' '}
                  <LocaleLink
                    href="/ai-zombie-hug"
                    className="text-[rgb(220,155,99)] underline-offset-2 hover:underline"
                  >
                    AI Zombie Hug
                  </LocaleLink>{' '}
                  ·{' '}
                  <LocaleLink
                    href="/enzo-fernandez-ai"
                    className="text-[rgb(220,155,99)] underline-offset-2 hover:underline"
                  >
                    Enzo Fernandez
                  </LocaleLink>
                </li>
                <li>
                  <strong className="font-semibold text-white/80">
                    Scenes &amp; film
                  </strong>{' '}
                  —{' '}
                  <LocaleLink
                    href="/58th-floor-ai-video"
                    className="text-[rgb(220,155,99)] underline-offset-2 hover:underline"
                  >
                    58th Floor
                  </LocaleLink>{' '}
                  ·{' '}
                  <LocaleLink
                    href="/tiny-desk-ai"
                    className="text-[rgb(220,155,99)] underline-offset-2 hover:underline"
                  >
                    Tiny Desk
                  </LocaleLink>{' '}
                  ·{' '}
                  <LocaleLink
                    href="/kairo-bad-times"
                    className="text-[rgb(220,155,99)] underline-offset-2 hover:underline"
                  >
                    Kairo Bad Times
                  </LocaleLink>{' '}
                  ·{' '}
                  <LocaleLink
                    href="/flying-car-ai"
                    className="text-[rgb(220,155,99)] underline-offset-2 hover:underline"
                  >
                    Flying Car
                  </LocaleLink>{' '}
                  ·{' '}
                  <LocaleLink
                    href="/gta-5-goodbye-ai-video"
                    className="text-[rgb(220,155,99)] underline-offset-2 hover:underline"
                  >
                    GTA 5 Goodbye
                  </LocaleLink>
                </li>
              </ul>
            </section>

            <section className={sectionClassName()} id="compare">
              <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                Fixed Template, Custom Swap or Image to Video?
              </h2>
              <div className="mt-5 overflow-x-auto rounded-xl border border-white/10">
                <table className="w-full min-w-[32rem] text-left text-sm">
                  <thead className="bg-white/5 text-white/70">
                    <tr>
                      <th className="px-4 py-3 font-semibold">You want</th>
                      <th className="px-4 py-3 font-semibold">Use</th>
                      <th className="px-4 py-3 font-semibold">You provide</th>
                    </tr>
                  </thead>
                  <tbody className="text-white/62">
                    {AI_VIDEO_TEMPLATES_COMPARE_ROWS.map((row) => (
                      <tr
                        key={row.want}
                        className="border-t border-white/8 align-top"
                      >
                        <td className="px-4 py-3">{row.want}</td>
                        <td className="px-4 py-3">{row.use}</td>
                        <td className="px-4 py-3">{row.provide}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className={sectionClassName()} id="credits">
              <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                Credits, Resolution and What You Get
              </h2>
              <p className="mt-4 text-base leading-7 text-white/62">
                Credits are one-time packs, not a subscription: Starter $4.99 /
                400 credits, Creator $9.99 / 850, Pro $19.99 / 1,750, Studio
                $39.99 / 3,600. Each template shows its own estimate in the
                composer — the In This Town Duo preset, for example, is about
                255 credits at 480p and 510 at 720p. Output is an MP4; most
                templates are 9:16, a few landscape. Length differs per template
                and is shown before you generate.
              </p>
            </section>

            <section className={sectionClassName()} id="consent">
              <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                Consent, Audio and AI Labels
              </h2>
              <p className="mt-4 text-base leading-7 text-white/62">
                Upload only your own photos, or photos of adults 18+ who
                explicitly agreed to both the generation and the publication. Do
                not upload celebrities or public figures. Do not present the
                output as real footage, and label AI-generated media where the
                law or the platform requires it. Use audio you have the right to
                publish — trend audio is not guaranteed to be inside the output.
                Genjutsu AI is independent and unaffiliated with the original
                creators of these trends or the platforms they spread on.
              </p>
            </section>

            <section className={sectionClassName()} id="explore-more">
              <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                Explore More
              </h2>
              <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-base text-[rgb(220,155,99)]">
                <li>
                  <LocaleLink
                    href="/"
                    className="underline-offset-2 hover:underline"
                  >
                    AI video generator
                  </LocaleLink>
                </li>
                <li>
                  <LocaleLink
                    href="/image-to-video"
                    className="underline-offset-2 hover:underline"
                  >
                    Image to Video
                  </LocaleLink>
                </li>
                <li>
                  <LocaleLink
                    href="/video-face-swap"
                    className="underline-offset-2 hover:underline"
                  >
                    Video Face Swap
                  </LocaleLink>
                </li>
                <li>
                  <LocaleLink
                    href="/genjutsu-prompts"
                    className="underline-offset-2 hover:underline"
                  >
                    Genjutsu prompts
                  </LocaleLink>
                </li>
                <li>
                  <LocaleLink
                    href="/pricing"
                    className="underline-offset-2 hover:underline"
                  >
                    Credit pricing
                  </LocaleLink>
                </li>
              </ul>
            </section>

            <section className={sectionClassName()} id="faq">
              <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                FAQ
              </h2>
              <dl className="mt-6 space-y-5">
                {AI_VIDEO_TEMPLATES_FAQS.map((item) => (
                  <div key={item.question}>
                    <dt className="text-base font-semibold text-white/88">
                      {item.question}
                    </dt>
                    <dd className="mt-2 text-base leading-7 text-white/62">
                      {item.answer}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          </div>
        </main>
      </div>

      <SiteFooter />
    </div>
  );
}

export const Route = createFileRoute('/ai-video-templates')({
  loader: () => {
    const locale = getLocale();
    const { canonical, alternates } = localeLinks(
      AI_VIDEO_TEMPLATES_PATH,
      locale,
      SEO_LOCALES
    );
    return {
      title: AI_VIDEO_TEMPLATES_TITLE,
      description: AI_VIDEO_TEMPLATES_DESCRIPTION,
      canonical,
      alternates,
    };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return {};
    const { title, description, canonical, alternates } = loaderData;
    return {
      meta: [
        { title },
        { name: 'description', content: description },
        ...socialMeta({
          title,
          description,
          url: canonical,
          image: absoluteUrl(OG_IMAGE),
        }),
      ],
      links: [{ rel: 'canonical', href: canonical }, ...alternates],
    };
  },
  component: AiVideoTemplatesPage,
});
