import { createFileRoute, redirect } from '@tanstack/react-router';
import { WandSparkles } from 'lucide-react';

import { Link } from '@/core/i18n/navigation';
import {
  estimateGenjutsuCreditsForProvider,
  GENJUTSU_CREDIT_PACKS,
} from '@/modules/genjutsu/pricing';
import {
  IN_THIS_TOWN_AI_VIDEO_ASPECT_RATIO,
  IN_THIS_TOWN_AI_VIDEO_DUO_TEMPLATE_DISPLAY_PATH,
  IN_THIS_TOWN_AI_VIDEO_DUO_TEMPLATE_DURATION_SECONDS,
  IN_THIS_TOWN_AI_VIDEO_DUO_TEMPLATE_POSTER_PATH,
  IN_THIS_TOWN_AI_VIDEO_SOLO_TEMPLATE_DISPLAY_PATH,
  IN_THIS_TOWN_AI_VIDEO_SOLO_TEMPLATE_DURATION_SECONDS,
  IN_THIS_TOWN_AI_VIDEO_SOLO_TEMPLATE_POSTER_PATH,
} from '@/modules/in-this-town-ai-video/constants';
import { resolveInThisTownAiVideoProviderTarget } from '@/modules/in-this-town-ai-video/provider';
import { absoluteUrl, localeLinks, socialMeta } from '@/lib/seo';
import { getLocale } from '@/paraglide/runtime.js';
import { InThisTownAiVideoGeneratorPanel } from '@/components/landing/InThisTownAiVideoGeneratorPanel';
import {
  LandingBreadcrumb,
  landingBreadcrumbJsonLd,
} from '@/components/landing/LandingBreadcrumb';
import { SiteFooter } from '@/components/landing/SiteFooter';
import { SiteHeader } from '@/components/landing/SiteHeader';
import { SeoJsonLd } from '@/components/seo-json-ld';

const PATH = '/in-this-town-ai-video';
const TITLE = 'In This Town AI Video Generator — Make Your Own Dance Cut';
const DESCRIPTION =
  'Remake the In This Town / Huss Huss Huss trend with 1 or 2 photos: switch Solo station or Duo studio templates on one page. Credits, no subscription.';
const POSTER = IN_THIS_TOWN_AI_VIDEO_DUO_TEMPLATE_POSTER_PATH;
const steps = [
  {
    name: 'Choose Solo or Duo',
    text: 'Duo loads the Huss Huss Huss studio dance (default). Solo loads the station-platform dance. You do not need to find or upload the original clip.',
  },
  {
    name: 'Add authorized photo(s)',
    text: 'Duo needs two adult photos (left and right dancers). Solo needs one. Full-body or knees-up photos with even light work best.',
  },
  {
    name: 'Confirm the role mapping',
    text: 'In Duo, left replaces the left dancer and right replaces the other. In Solo, your photo replaces the single station dancer for the whole clip.',
  },
  {
    name: 'Choose resolution and generate',
    text: 'Start with 480p or choose 720p. Review the credit estimate before submitting. The output follows the selected vertical template.',
  },
  {
    name: 'Download and share responsibly',
    text: 'Download the MP4, check identity consistency and timing, and use audio you are allowed to publish. Apply an AI-generated label where required.',
  },
];
const faqs = [
  {
    question: 'Is this the official In This Town AI tool?',
    answer:
      'No. Genjutsu AI is independent and is not affiliated with the original creator or other tools using this name.',
  },
  {
    question: 'Can I make it from one photo?',
    answer:
      'Yes. Switch the generator to Solo for the station-platform template. Duo still needs two photos. For a one-photo gym lip-sync animation, use Image to Video; precise lip sync is not guaranteed.',
  },
  {
    question: 'What is the difference between Solo and Duo?',
    answer:
      'Duo is the two-person studio dance (homepage Huss Huss Huss AI card). Solo is a one-person station-platform dance on the same landing page.',
  },
  {
    question: 'Do I need the original TikTok clip?',
    answer:
      'No. Both fixed templates are already loaded. For a custom gym remake, use a clip you have the rights to use in the homepage generator.',
  },
  {
    question: 'How long is the result?',
    answer: `Duo is about ${IN_THIS_TOWN_AI_VIDEO_DUO_TEMPLATE_DURATION_SECONDS.toFixed(1)} seconds. Solo is about ${IN_THIS_TOWN_AI_VIDEO_SOLO_TEMPLATE_DURATION_SECONDS.toFixed(1)} seconds. The actual output may vary slightly.`,
  },
  {
    question: 'Is the output vertical?',
    answer: 'Yes, both fixed templates are 9:16. Choose 480p or 720p.',
  },
  {
    question: 'Does the download include the trend audio?',
    answer:
      'Audio can vary by generation. Do not assume the output includes licensed trend music; use an audio track you have permission to publish.',
  },
  {
    question: 'Why does my version not look like the gym clip I saw?',
    answer:
      'Neither fixed preset is the gym lip-sync scene. Duo is a studio dance; Solo is a station dance. For a gym version, bring your own authorized clip to the homepage generator or animate a photo in Image to Video.',
  },
  {
    question:
      'Is this the same as the Huss Huss Huss template on your homepage?',
    answer:
      'The homepage card opens this page on Duo (two-person studio). You can switch to Solo here for the one-photo station template.',
  },
  {
    question: 'Do I need everyone’s permission?',
    answer:
      'Yes. Use yourself or adults who explicitly authorized the generation and publication, and label AI-generated media where required.',
  },
  {
    question: 'Is it free to try?',
    answer:
      'You can open the generator and inspect the estimated credits before paying. Generation uses credits.',
  },
];
const links = [
  ['Image to Video', '/image-to-video'],
  ['Video Face Swap', '/video-face-swap'],
  ['Genjutsu prompts', '/genjutsu-prompts'],
  [
    'Huss Huss Huss AI studio dance walkthrough',
    '/blog/how-to-make-huss-huss-huss-ai-video',
  ],
  ['58th Floor AI video', '/58th-floor-ai-video'],
  ['GTA 5 Goodbye AI video', '/gta-5-goodbye-ai-video'],
  ['Credit pricing', '/pricing'],
] as const;
const section = 'mx-auto max-w-5xl scroll-mt-24 py-10 md:py-14';
const heading =
  'text-foreground text-3xl font-semibold tracking-tight sm:text-4xl';
const prose =
  'text-muted-foreground mt-4 space-y-4 text-sm leading-7 sm:text-base';
function Page() {
  const { creditProvider, creditModel } = Route.useLoaderData();
  const canonical = localeLinks(PATH, 'en', ['en']).canonical;
  const credits = (resolution: '480p' | '720p') =>
    estimateGenjutsuCreditsForProvider({
      provider: creditProvider,
      model: creditModel,
      durationSeconds: IN_THIS_TOWN_AI_VIDEO_DUO_TEMPLATE_DURATION_SECONDS,
      resolution,
      aspectRatio: IN_THIS_TOWN_AI_VIDEO_ASPECT_RATIO,
    });
  return (
    <div className="bg-background text-foreground flex min-h-screen flex-col">
      <SeoJsonLd
        value={{
          '@context': 'https://schema.org',
          '@type': 'WebApplication',
          name: 'In This Town AI Video Generator',
          applicationCategory: 'MultimediaApplication',
          operatingSystem: 'Web',
          url: canonical,
          description: DESCRIPTION,
          image: absoluteUrl(POSTER),
          offers: {
            '@type': 'Offer',
            priceCurrency: 'USD',
            description: 'One-time credit packs; cost shown before generation',
          },
        }}
      />
      <SeoJsonLd
        value={{
          '@context': 'https://schema.org',
          '@type': 'HowTo',
          name: 'How to make an In This Town AI video',
          totalTime: 'PT3M',
          step: steps.map((s, i) => ({
            '@type': 'HowToStep',
            position: i + 1,
            ...s,
          })),
        }}
      />
      <SeoJsonLd
        value={{
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: faqs.map((f) => ({
            '@type': 'Question',
            name: f.question,
            acceptedAnswer: { '@type': 'Answer', text: f.answer },
          })),
        }}
      />
      <SeoJsonLd
        value={landingBreadcrumbJsonLd({
          canonical,
          pageName: 'In This Town AI Video',
          variant: 'templates-child',
        })}
      />
      <SiteHeader />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 md:px-5">
        <section className="pt-3 pb-10 text-center">
          <LandingBreadcrumb
            currentLabel="In This Town AI Video"
            variant="templates-child"
            tone="light"
            className="mb-5"
          />
          <div className="border-primary/20 bg-primary/10 text-primary mx-auto mb-4 flex w-fit items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium">
            <WandSparkles className="size-3.5" /> In This Town · Huss Huss Huss
            trend
          </div>
          <h1 className="mx-auto max-w-4xl text-[34px] leading-[1.08] font-bold tracking-tight sm:text-[44px] md:text-[56px]">
            In This Town AI Video Generator
          </h1>
          <p className="text-muted-foreground mx-auto mt-5 max-w-3xl text-base leading-7 sm:text-lg">
            Make your own Huss Huss Huss cut. Default Duo swaps two studio
            dancers; switch to Solo for the station-platform dance with one
            photo. No editing timeline.
          </p>
          <p className="text-muted-foreground mx-auto mt-3 text-sm">
            1 or 2 photos · 9:16 · Solo/Duo templates · 480p or 720p · one-time
            credits
          </p>
          <div id="generator" className="mt-8 scroll-mt-24 text-left sm:mt-10">
            <InThisTownAiVideoGeneratorPanel
              creditProvider={creditProvider}
              creditModel={creditModel}
            />
          </div>
          <aside className="border-border bg-muted/30 mx-auto mt-6 max-w-5xl rounded-xl border p-5 text-left text-sm leading-7">
            <strong>What this page does — and doesn't</strong>
            <p className="text-muted-foreground mt-2">
              Duo is a two-person studio dance; Solo is a one-person station
              dance. Neither is a gym lip-sync preset. For the empty-court or
              dumbbell version, bring your own authorized motion clip to the{' '}
              <Link href="/" className="underline">
                homepage generator
              </Link>
              , or animate a single photo in{' '}
              <Link href="/image-to-video" className="underline">
                Image to Video
              </Link>
              . Neither path guarantees frame-accurate lip sync.
            </p>
          </aside>
        </section>
        <section id="template-preview" className={section}>
          <h2 className="text-muted-foreground text-xs font-semibold tracking-[0.18em] uppercase">
            Template preview
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="border-border bg-muted/30 overflow-hidden rounded-[20px] border p-2.5">
              <p className="text-foreground mb-2 px-1 text-sm font-medium">
                Duo — studio dance
              </p>
              <video
                src={IN_THIS_TOWN_AI_VIDEO_DUO_TEMPLATE_DISPLAY_PATH}
                poster={IN_THIS_TOWN_AI_VIDEO_DUO_TEMPLATE_POSTER_PATH}
                title="In This Town Duo fixed template"
                controls
                playsInline
                preload="metadata"
                className="bg-background aspect-[9/16] max-h-[420px] w-full rounded-xl object-contain"
              />
              <div className="mt-2 grid grid-cols-2 gap-2">
                <img
                  src="/videos/demos/in-this-town-duo-preview-01.jpg"
                  alt="In This Town Duo template still: two studio dancers facing camera"
                  loading="lazy"
                  className="bg-background aspect-[9/16] w-full rounded-lg object-contain"
                />
                <img
                  src="/videos/demos/in-this-town-duo-preview-02.jpg"
                  alt="In This Town Duo template still: mid-choreography studio two-shot"
                  loading="lazy"
                  className="bg-background aspect-[9/16] w-full rounded-lg object-contain"
                />
              </div>
            </div>
            <div className="border-border bg-muted/30 overflow-hidden rounded-[20px] border p-2.5">
              <p className="text-foreground mb-2 px-1 text-sm font-medium">
                Solo — station platform
              </p>
              <video
                src={IN_THIS_TOWN_AI_VIDEO_SOLO_TEMPLATE_DISPLAY_PATH}
                poster={IN_THIS_TOWN_AI_VIDEO_SOLO_TEMPLATE_POSTER_PATH}
                title="In This Town Solo fixed template"
                controls
                playsInline
                preload="metadata"
                className="bg-background aspect-[9/16] max-h-[420px] w-full rounded-xl object-contain"
              />
              <div className="mt-2 grid grid-cols-2 gap-2">
                <img
                  src="/videos/demos/in-this-town-solo-preview-01.jpg"
                  alt="In This Town Solo template still: dancer on the station platform"
                  loading="lazy"
                  className="bg-background aspect-[9/16] w-full rounded-lg object-contain"
                />
                <img
                  src="/videos/demos/in-this-town-solo-preview-02.jpg"
                  alt="In This Town Solo template still: mid-dance on the wooden platform"
                  loading="lazy"
                  className="bg-background aspect-[9/16] w-full rounded-lg object-contain"
                />
              </div>
            </div>
          </div>
          <p className="text-muted-foreground mt-3 text-center text-xs">
            Fixed Duo and Solo templates — motion reference only, not generated
            face-swap results from your photos.
          </p>
        </section>
        <section className={section}>
          <h2 className={heading}>What Is the In This Town Video?</h2>
          <div className={prose}>
            <p>
              The In This Town catchphrase, also known as Huss Huss Huss, comes
              from a Roblox storytime trend in which the narrator contrasts
              going out partying with basketball practice. The repeated breaths
              became a hook for lip dubs, gym remakes and dance edits. The
              studio duo version above uses a different scene and follows the
              same recognizable cultural trend.
            </p>
            <p>
              A gym interpretation typically uses four beats: a deadpan setup,
              three audible breaths, a cut to an empty court or a gym bench, and
              a restrained final hold. These are creative directions, not
              features of the fixed studio template.
            </p>
          </div>
        </section>
        <section className={section}>
          <h2 className={heading}>Three Ways to Make Your Own Cut</h2>
          <div className="mt-6 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b">
                  <th className="p-3">Route</th>
                  <th className="p-3">Inputs</th>
                  <th className="p-3">Best for</th>
                </tr>
              </thead>
              <tbody className="text-muted-foreground">
                <tr className="border-b">
                  <td className="p-3">Fixed Duo preset</td>
                  <td className="p-3">Two photos</td>
                  <td className="p-3">
                    Ready-made vertical studio choreography
                  </td>
                </tr>
                <tr className="border-b">
                  <td className="p-3">Fixed Solo preset</td>
                  <td className="p-3">One photo</td>
                  <td className="p-3">Ready-made station-platform dance</td>
                </tr>
                <tr className="border-b">
                  <td className="p-3">Custom Objects Swap</td>
                  <td className="p-3">
                    Authorized source clip and reference photos
                  </td>
                  <td className="p-3">
                    Your own gym footage and performance timing
                  </td>
                </tr>
                <tr>
                  <td className="p-3">Image to Video</td>
                  <td className="p-3">One photo and a motion prompt</td>
                  <td className="p-3">
                    A fresh gym animation, without guaranteed lip sync
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
        <section id="how-to" className={section}>
          <h2 className={heading}>How to Make an In This Town AI Video</h2>
          <ol className="mt-8 space-y-6">
            {steps.map((s, i) => (
              <li key={s.name} className="flex gap-4">
                <span className="bg-primary/15 text-primary flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold">
                  {i + 1}
                </span>
                <div>
                  <h3 className="font-semibold">{s.name}</h3>
                  <p className="text-muted-foreground mt-1 text-sm leading-7">
                    {s.text}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>
        <section className={section}>
          <h2 className={heading}>
            Make a Gym Cut with Your Own Clip or Photo
          </h2>
          <div className={prose}>
            <p>
              For a gym remake, film or obtain a vertical clip you have
              permission to use. Open the{' '}
              <Link href="/" className="underline">
                homepage generator
              </Link>
              , choose Objects Swap, upload the clip and authorized reference
              photos, and identify the lifter in the prompt. Keep the fixed
              camera, empty gym, lighting and source timing. A swap may follow
              the source movement, but verify the mouth and identity before
              publishing.
            </p>
            <p>
              Without a clip, open{' '}
              <Link href="/image-to-video" className="underline">
                Image to Video
              </Link>{' '}
              and upload a clear photo with space around the subject. Try this
              motion prompt:
            </p>
            <p className="border-border bg-muted/30 rounded-lg border p-4">
              A person seated on a gym bench curls a dumbbell once, fixed
              camera, deadpan expression, no zoom or camera movement.
            </p>
            <p>
              Choose the duration, resolution and sound settings available for
              your selected model. Use a vertical reference rather than cropping
              away the dumbbell arm. Caption one line per beat and leave a short
              final hold.
            </p>
          </div>
        </section>
        <section className={section}>
          <h2 className={heading}>Audio, Consent and AI Labels</h2>
          <div className={prose}>
            <p>
              Use a track you have the right to publish. Platform music
              libraries may have different rules for organic posts and
              commercial use. Genjutsu claims no rights in third-party audio.
            </p>
            <p>
              Only upload photos of yourself or adults aged 18+ who explicitly
              agreed to generation and publication. Do not upload celebrities or
              public figures, misrepresent the output as real footage, or use
              unauthorized likenesses. Label AI-generated media when required.
              Genjutsu AI is independent and unaffiliated with the original
              creators, TikTok or Know Your Meme.
            </p>
          </div>
        </section>
        <section className={section}>
          <h2 className={heading}>What It Costs</h2>
          <div className={prose}>
            <p>
              Credit packs are one-time purchases, not a subscription. The Duo
              preset estimate is {credits('480p')} credits at 480p or{' '}
              {credits('720p')} credits at 720p; Solo may differ slightly with
              its longer template. The composer shows your estimate before
              submission and the server confirms the actual charge.
            </p>
          </div>
          <div className="mt-6 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b">
                  <th className="p-3">Pack</th>
                  <th className="p-3">Price</th>
                  <th className="p-3">Credits</th>
                </tr>
              </thead>
              <tbody>
                {GENJUTSU_CREDIT_PACKS.map((p) => (
                  <tr key={p.id} className="border-b">
                    <td className="p-3">{p.name}</td>
                    <td className="p-3">${(p.priceCents / 100).toFixed(2)}</td>
                    <td className="p-3">{p.credits.toLocaleString('en-US')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <section id="faq" className={section}>
          <h2 className={heading}>In This Town AI Video FAQ</h2>
          <div className="mt-8 space-y-6">
            {faqs.map((f) => (
              <div key={f.question}>
                <h3 className="font-semibold">{f.question}</h3>
                <p className="text-muted-foreground mt-2 text-sm leading-7">
                  {f.answer}
                </p>
              </div>
            ))}
          </div>
        </section>
        <section className={section}>
          <h2 className={heading}>Explore More</h2>
          <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-3 text-sm">
            {links.map(([label, href]) => (
              <li key={href}>
                <Link href={href} className="underline underline-offset-2">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
export const Route = createFileRoute('/in-this-town-ai-video')({
  beforeLoad: () => {
    if (getLocale() !== 'en')
      throw redirect({ href: PATH, statusCode: 307, reloadDocument: true });
  },
  loader: () => {
    const target = resolveInThisTownAiVideoProviderTarget();
    return { creditProvider: target.provider, creditModel: target.model };
  },
  head: () => {
    const { canonical, alternates } = localeLinks(PATH, 'en', ['en']);
    return {
      meta: [
        { title: TITLE },
        { name: 'description', content: DESCRIPTION },
        ...socialMeta({
          title: TITLE,
          description: DESCRIPTION,
          url: canonical,
          image: absoluteUrl(POSTER),
        }),
      ],
      links: [{ rel: 'canonical', href: canonical }, ...alternates],
    };
  },
  component: Page,
});
