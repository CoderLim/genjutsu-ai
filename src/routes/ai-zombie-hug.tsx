import { createFileRoute } from '@tanstack/react-router';
import {
  CheckCircle2,
  Film,
  Images,
  Sparkles,
  WandSparkles,
} from 'lucide-react';

import { Link } from '@/core/i18n/navigation';
import { resolveZombieHugProviderTarget } from '@/modules/zombie-hug/provider';
import { absoluteUrl, localeLinks, socialMeta } from '@/lib/seo';
import { m } from '@/paraglide/messages.js';
import { getLocale } from '@/paraglide/runtime.js';
import {
  LandingBreadcrumb,
  landingBreadcrumbJsonLd,
} from '@/components/landing/LandingBreadcrumb';
import { SiteFooter } from '@/components/landing/SiteFooter';
import { SiteHeader } from '@/components/landing/SiteHeader';
import { ZombieHugGeneratorPanel } from '@/components/landing/ZombieHugGeneratorPanel';

const FAQ_ITEMS = [
  {
    question: 'What is the AI zombie hug trend?',
    answer:
      "A two-photo AI video format where someone you love appears as a zombie, you can't shoot them, and the gray scene hard-cuts to a warm memory of you holding each other.",
  },
  {
    question: 'How do I make an AI zombie hug video?',
    answer:
      'Upload two clear images, one for each role, then generate. This page uses a fixed motion-transfer template so you get the cold standoff, lowered gun, and warm embrace in one clip — about 10 minutes.',
  },
  {
    question: 'What app is used for the zombie hug trend?',
    answer:
      'This page runs Genjutsu motion transfer with a fixed zombie hug template. Tutorials online also use Dreamina or CapCut, Kling, and Google Flow (Veo).',
  },
  {
    question: 'Is there a free way to do it?',
    answer:
      'You can preview the template and pick photos here before spending credits. Generation uses your Genjutsu AI balance. Dreamina, CapCut, and Kling also hand out free daily credits if you build the clips yourself.',
  },
  {
    question: 'Why does my zombie not look like my partner?',
    answer:
      'The face drifts when the model has too little to work with. Use a sharp, front-facing photo, keep makeup light around the eyes, and avoid sunglasses or group shots.',
  },
  {
    question: 'Can I do it with my dog or cat?',
    answer:
      "Yes, and it's one of the most popular versions. Keep the zombie details subtle and give the pet one recognizable item, like a collar tag.",
  },
  {
    question: 'How long is the video?',
    answer:
      'The clips that travel are around 15 seconds, vertical 9:16, with the cut landing exactly where the zombie reaches you. This preset is about 15 seconds.',
  },
  {
    question: 'Is it okay to turn real people into zombies with AI?',
    answer:
      "Only with photos of people who agreed to it, or your own pet. Don't use strangers, celebrities or other people's kids, and label it as AI-generated where the platform asks.",
  },
] as const;

const ZOMBIE_FAQ_COPY = [
  { question: m['site.zombie.faq1_q'], answer: m['site.zombie.faq1_a'] },
  { question: m['site.zombie.faq2_q'], answer: m['site.zombie.faq2_a'] },
  { question: m['site.zombie.faq3_q'], answer: m['site.zombie.faq3_a'] },
  { question: m['site.zombie.faq4_q'], answer: m['site.zombie.faq4_a'] },
  { question: m['site.zombie.faq5_q'], answer: m['site.zombie.faq5_a'] },
  { question: m['site.zombie.faq6_q'], answer: m['site.zombie.faq6_a'] },
  { question: m['site.zombie.faq7_q'], answer: m['site.zombie.faq7_a'] },
  { question: m['site.zombie.faq8_q'], answer: m['site.zombie.faq8_a'] },
];
function getZombieFaqItems() {
  return FAQ_ITEMS.map((item, index) => ({
    ...item,
    question: ZOMBIE_FAQ_COPY[index]?.question() ?? item.question,
    answer: ZOMBIE_FAQ_COPY[index]?.answer() ?? item.answer,
  }));
}
const ZOMBIE_PHOTO_COPY = [
  { need: m['site.zombie.photo1_need'], why: m['site.zombie.photo1_why'] },
  { need: m['site.zombie.photo2_need'], why: m['site.zombie.photo2_why'] },
  { need: m['site.zombie.photo3_need'], why: m['site.zombie.photo3_why'] },
  { need: m['site.zombie.photo4_need'], why: m['site.zombie.photo4_why'] },
];
const ZOMBIE_VERSION_COPY = [
  {
    title: m['site.zombie.version1_title'],
    description: m['site.zombie.version1_desc'],
  },
  {
    title: m['site.zombie.version2_title'],
    description: m['site.zombie.version2_desc'],
  },
  {
    title: m['site.zombie.version3_title'],
    description: m['site.zombie.version3_desc'],
  },
];

function faqJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: getZombieFaqItems().map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}

function howToJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: m['site.zombie.how_title'](),
    totalTime: 'PT10M',
    step: [
      {
        '@type': 'HowToStep',
        position: 1,
        name: m['site.zombie.step1_title'](),
        text: m['site.zombie.step1_desc'](),
      },
      {
        '@type': 'HowToStep',
        position: 2,
        name: m['site.zombie.step2_title'](),
        text: m['site.zombie.step2_desc'](),
      },
      {
        '@type': 'HowToStep',
        position: 3,
        name: m['site.zombie.step3_title'](),
        text: m['site.zombie.step3_desc'](),
      },
    ],
  };
}

function graphJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@graph': [howToJsonLd(), faqJsonLd()],
  };
}

function JsonLd({ value }: { value: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(value) }}
    />
  );
}

function AiZombieHugPage() {
  const { creditProvider } = Route.useLoaderData();

  return (
    <div className="bg-background text-foreground flex min-h-screen flex-col">
      <JsonLd value={graphJsonLd()} />
      <JsonLd
        value={landingBreadcrumbJsonLd({
          canonical: absoluteUrl('/ai-zombie-hug'),
          pageName: 'AI Zombie Hug',
          variant: 'templates-child',
        })}
      />

      <SiteHeader />

      <div className="relative">
        <section className="mx-auto w-full max-w-7xl px-4 pt-3 pb-12 text-center md:px-5 md:pb-16">
          <LandingBreadcrumb
            currentLabel="AI Zombie Hug"
            variant="templates-child"
            tone="light"
            className="mb-5"
          />
          <div className="border-primary/20 bg-primary/10 text-primary mx-auto mb-4 flex w-fit items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium">
            <WandSparkles className="size-3.5" />
            {m['site.zombie.hero_badge']()}
          </div>

          <h1 className="text-foreground mx-auto max-w-4xl text-[34px] leading-[1.08] font-bold tracking-[-1.4px] sm:text-[44px] md:text-[56px]">
            {m['site.zombie.hero_title']()}
          </h1>
          <p className="text-muted-foreground mx-auto mt-5 max-w-3xl text-base leading-7 sm:text-lg">
            {m['site.zombie.hero_desc']()}
          </p>

          <div id="generator" className="mt-8 scroll-mt-24 text-left sm:mt-10">
            <ZombieHugGeneratorPanel creditProvider={creditProvider} />
          </div>
        </section>
      </div>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 md:px-5">
        <section id="zombie-hug-trend" className="scroll-mt-24 py-14 md:py-20">
          <div className="mx-auto max-w-5xl">
            <h2 className="text-foreground text-3xl font-semibold tracking-tight sm:text-4xl">
              {m['site.zombie.trend_title']()}
            </h2>
            <div className="text-muted-foreground mt-5 space-y-4 text-sm leading-7 sm:text-base">
              <p>{m['site.zombie.trend_intro1']()}</p>
              <ol className="list-decimal space-y-3 pl-5">
                <li>
                  <strong className="text-foreground/80">
                    {m['site.zombie.beat1_title']()}
                  </strong>{' '}
                  {m['site.zombie.beat1_desc']()}
                </li>
                <li>
                  <strong className="text-foreground/80">
                    {m['site.zombie.beat2_title']()}
                  </strong>{' '}
                  {m['site.zombie.beat2_desc']()}
                </li>
                <li>
                  <strong className="text-foreground/80">
                    {m['site.zombie.beat3_title']()}
                  </strong>{' '}
                  {m['site.zombie.beat3_desc']()}
                </li>
                <li>
                  <strong className="text-foreground/80">
                    {m['site.zombie.beat4_title']()}
                  </strong>{' '}
                  {m['site.zombie.beat4_desc']()}
                </li>
              </ol>
              <p>{m['site.zombie.trend_intro2']()}</p>
            </div>
          </div>
        </section>

        <section className="py-14 md:py-20">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-primary text-xs font-semibold tracking-[0.18em] uppercase">
              {m['site.zombie.three_steps']()}
            </p>
            <h2 className="text-foreground mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
              {m['site.zombie.how_title']()}
            </h2>
          </div>

          <div className="mt-9 grid gap-4 md:grid-cols-3">
            {[
              {
                icon: Images,
                title: m['site.zombie.step1_title'](),
                text: m['site.zombie.step1_desc'](),
              },
              {
                icon: Sparkles,
                title: m['site.zombie.step2_title'](),
                text: m['site.zombie.step2_desc'](),
              },
              {
                icon: Film,
                title: m['site.zombie.step3_title'](),
                text: m['site.zombie.step3_desc'](),
              },
            ].map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.title}
                  className="border-border/70 bg-card/95 rounded-2xl border p-5"
                >
                  <span className="bg-primary/10 text-primary flex size-10 items-center justify-center rounded-xl">
                    <Icon className="size-5" />
                  </span>
                  <h3 className="text-foreground mt-5 text-lg font-semibold">
                    {step.title}
                  </h3>
                  <p className="text-muted-foreground mt-2 text-sm leading-6">
                    {step.text}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="border-border/70 bg-card/60 mx-auto mt-12 max-w-3xl rounded-2xl border p-5 sm:p-6">
            <h3 className="text-foreground text-lg font-semibold">
              {m['site.zombie.prompt_title']()}
            </h3>
            <p className="text-muted-foreground mt-2 text-sm leading-6">
              {m['site.zombie.prompt_desc']()}
            </p>
            <div className="text-muted-foreground mt-5 space-y-4 text-sm leading-6">
              <div>
                <p className="text-foreground/85 font-medium">
                  {m['site.zombie.cold']()}
                </p>
                <blockquote className="border-border/60 bg-background/50 mt-2 rounded-xl border p-4">
                  {m['site.zombie.cold_prompt']()}
                </blockquote>
              </div>
              <div>
                <p className="text-foreground/85 font-medium">
                  {m['site.zombie.warm']()}
                </p>
                <blockquote className="border-border/60 bg-background/50 mt-2 rounded-xl border p-4">
                  {m['site.zombie.warm_prompt']()}
                </blockquote>
              </div>
            </div>
          </div>
        </section>

        <section className="py-14 md:py-20">
          <h2 className="text-foreground text-3xl font-semibold tracking-tight sm:text-4xl">
            {m['site.zombie.photo_title']()}
          </h2>
          <div className="border-border/70 mt-7 overflow-x-auto rounded-2xl border">
            <table className="w-full min-w-[560px] border-collapse text-left text-sm">
              <thead className="bg-card text-foreground/80">
                <tr>
                  <th className="px-4 py-3 font-semibold">
                    {m['site.zombie.need']()}
                  </th>
                  <th className="px-4 py-3 font-semibold">
                    {m['site.zombie.why']()}
                  </th>
                </tr>
              </thead>
              <tbody className="text-muted-foreground divide-border/60 divide-y">
                {[
                  [
                    'One clear, front-facing face',
                    'The model has too little reference otherwise, and the face drifts between the two clips',
                  ],
                  [
                    'Good even light',
                    'Dark or backlit photos come back with a different person',
                  ],
                  [
                    'One recognizable detail',
                    "The necklace, the collar tag, the scar — that's the moment the gun goes down",
                  ],
                  [
                    'No kids, no public figures',
                    'Only people who agreed to it; label the video as AI where the platform asks',
                  ],
                ].map(([need, why], index) => (
                  <tr key={need}>
                    <td className="text-foreground/80 px-4 py-3 font-medium">
                      {ZOMBIE_PHOTO_COPY[index]?.need() ?? need}
                    </td>
                    <td className="px-4 py-3">
                      {ZOMBIE_PHOTO_COPY[index]?.why() ?? why}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="py-14 md:py-20">
          <h2 className="text-foreground text-3xl font-semibold tracking-tight sm:text-4xl">
            {m['site.zombie.versions_title']()}
          </h2>
          <div className="mt-7 grid gap-3 md:grid-cols-3">
            {[
              [
                'The couple version',
                'The original. Her photo plus his selfie, ending in the beach memory.',
              ],
              [
                'The pet version',
                'A dog or cat runs into open arms instead of a person. Keep the zombie details subtle (cloudy eyes, matted fur) and give the pet one recognizable item, like a collar tag.',
              ],
              [
                'The family version',
                "A parent you'd never shoot. This one lands hardest with people doing it as a memory, so keep the zombie makeup light around the eyes and mouth.",
              ],
            ].map(([title, text], index) => (
              <div
                key={title}
                className="border-border/70 bg-card/95 rounded-2xl border p-5"
              >
                <h3 className="text-foreground font-semibold">
                  {ZOMBIE_VERSION_COPY[index]?.title() ?? title}
                </h3>
                <p className="text-muted-foreground mt-2 text-sm leading-6">
                  {ZOMBIE_VERSION_COPY[index]?.description() ?? text}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section id="ai-zombie-trend" className="scroll-mt-24 py-14 md:py-20">
          <div className="mx-auto max-w-5xl">
            <h2 className="text-foreground text-3xl font-semibold tracking-tight sm:text-4xl">
              {m['site.zombie.vs_title']()}
            </h2>
            <p className="text-muted-foreground mt-5 text-sm leading-7 sm:text-base">
              {m['site.zombie.vs_desc1']()}{' '}
              <Link
                href="/"
                className="text-primary underline-offset-2 hover:underline"
              >
                {m['site.hero.motion']()}
              </Link>
              . Prefer to swap your own face into this clip? Try{' '}
              <Link
                href="/live-face-swap"
                className="text-primary underline-offset-2 hover:underline"
              >
                live face swap
              </Link>
              .
            </p>
          </div>
        </section>

        <section className="py-14 md:py-20">
          <h2 className="text-foreground text-3xl font-semibold tracking-tight sm:text-4xl">
            FAQ
          </h2>
          <div className="border-border/70 bg-card/60 divide-border/60 mt-7 divide-y rounded-2xl border px-5 sm:px-7">
            {getZombieFaqItems().map((item) => (
              <details key={item.question} className="group py-5">
                <summary className="text-foreground/85 cursor-pointer list-none pr-6 text-sm font-semibold sm:text-base">
                  {item.question}
                </summary>
                <p className="text-muted-foreground mt-3 max-w-3xl text-sm leading-7">
                  {item.answer}
                </p>
              </details>
            ))}
          </div>
        </section>

        <section className="pb-20">
          <div className="border-border/70 bg-card/60 rounded-[26px] border p-6 text-center sm:p-10">
            <ul className="text-muted-foreground mx-auto mb-5 flex max-w-xl flex-col gap-2 text-left text-sm">
              {[
                m['site.zombie.cta_tip1'](),
                m['site.zombie.cta_tip2'](),
                m['site.zombie.cta_tip3'](),
              ].map((tip) => (
                <li key={tip} className="flex gap-2">
                  <CheckCircle2 className="text-primary mt-0.5 size-4 shrink-0" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
            <h2 className="text-foreground text-2xl font-semibold tracking-tight sm:text-3xl">
              {m['site.zombie.cta_title']()}
            </h2>
            <p className="text-muted-foreground mx-auto mt-3 max-w-2xl text-sm leading-7">
              {m['site.zombie.cta_desc']()}
            </p>
            <a
              href="#generator"
              className="mt-6 inline-flex h-11 items-center justify-center rounded-xl bg-[rgb(204,144,92)] px-6 text-sm font-semibold text-[rgb(247,246,243)] transition hover:brightness-105"
            >
              {m['site.generator.generate']()}
            </a>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

export const Route = createFileRoute('/ai-zombie-hug')({
  loader: () => {
    const locale = getLocale();
    const target = resolveZombieHugProviderTarget();
    return { locale, creditProvider: target.provider };
  },
  head: ({ loaderData }) => {
    const locale = loaderData?.locale ?? 'en';
    const { canonical, alternates } = localeLinks('/ai-zombie-hug', locale);
    return {
      meta: [
        { title: m['site.zombie.page_title']() },
        { name: 'description', content: m['site.zombie.page_description']() },
        ...socialMeta({
          title: m['site.zombie.page_title'](),
          description: m['site.zombie.page_description'](),
          url: canonical,
        }),
      ],
      links: [{ rel: 'canonical', href: canonical }, ...alternates],
    };
  },
  component: AiZombieHugPage,
});
