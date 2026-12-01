/**
 * English-only editorial for /ai-video-templates.
 * Card blurbs are unique — core/high-volume from the SEO brief;
 * others take the first “What is…” sentence from each product page.
 */

export const AI_VIDEO_TEMPLATES_PATH = '/ai-video-templates';

export const AI_VIDEO_TEMPLATES_TITLE =
  'AI Video Templates — One Photo, Any Trend | Genjutsu AI';

export const AI_VIDEO_TEMPLATES_DESCRIPTION =
  'Browse Genjutsu AI video templates: drop one photo into dance, meme or film trend scenes, or swap the subject in your own clip. Credits, no subscription.';

export const AI_VIDEO_TEMPLATES_H1 =
  'AI Video Templates — Pick a Trend, Add Your Photo';

export const AI_VIDEO_TEMPLATES_LEAD =
  'Every template on this page is a ready-made scene you can put yourself into. Pick a trend, upload one photo — a few presets take two — and Genjutsu AI renders a short clip with your face and body inside the original camera move. Most outputs are 9:16 for Shorts and Reels; a few stay landscape. No timeline, no keyframes. You pay in credits, and the composer shows the estimate before you generate.';

export const AI_VIDEO_TEMPLATES_META_LINE =
  'Updated December 2026 · 19 templates · 480p or 720p';

export type AiVideoTemplateCard = {
  id: string;
  title: string;
  href: string;
  description: string;
  facts: string;
  poster: string;
  category: 'core' | 'trending' | 'dance' | 'memes' | 'scenes';
};

/** Directory order: core 3 → high-volume 3 → dance → memes → scenes. */
export const AI_VIDEO_TEMPLATE_CARDS: readonly AiVideoTemplateCard[] = [
  {
    id: 'image-to-video',
    title: 'Image to Video AI',
    href: '/image-to-video',
    description:
      'Turn a single still into a moving shot with a motion prompt. No timeline — upload a photo, describe the camera or subject motion, and download an MP4.',
    facts: '1 photo · prompt-driven · social-ready MP4',
    poster: '/videos/image-to-video-hero-poster.jpg',
    category: 'core',
  },
  {
    id: 'video-face-swap',
    title: 'Video Face Swap',
    href: '/video-face-swap',
    description:
      'Replace the subject in a clip you already have with one authorized portrait. Keep the original body motion and scene while AI adapts the head to the camera.',
    facts: '1 portrait + your clip · 3–120s · 480p or 720p',
    poster: '/og/video-face-swap.jpg',
    category: 'core',
  },
  {
    id: 'genjutsu-prompts',
    title: 'Genjutsu Prompts',
    href: '/genjutsu-prompts',
    description:
      'Sixteen working prompt examples for restyling a clip with Genjutsu motion transfer or object swap — copy a prompt, swap the references, generate.',
    facts: '16 prompt examples · restyle any authorized clip',
    poster: '/readme/motion-transfer.jpg',
    category: 'core',
  },
  {
    id: 'hotel-lobby',
    title: 'Hotel Lobby AI',
    href: '/hotel-lobby-ai',
    description:
      'Put one or two photos into the hotel-lobby dance cut and keep the original camera move — orange booth energy, landscape frame.',
    facts: '1–2 photos · orange booth duet · 16:9',
    poster: '/readme/hotel-lobby.jpg',
    category: 'trending',
  },
  {
    id: 'coldplay-kiss-cam',
    title: 'Coldplay Kiss Cam',
    href: '/coldplay-kiss-cam',
    description:
      'The jumbotron kiss-cam moment, rebuilt with your own photos instead of the broadcast footage.',
    facts: '1–2 photos · ~10s · 9:16 · 480p or 720p',
    poster: '/videos/coldplay-kiss-cam-tpl-poster.jpg',
    category: 'trending',
  },
  {
    id: 'in-this-town',
    title: 'In This Town (Huss Huss Huss)',
    href: '/in-this-town-ai-video',
    description:
      'Two-photo studio Duo dance, or a one-photo Solo station-platform version — both presets on one page.',
    facts: '1 or 2 photos · Solo/Duo · 9:16 · 480p or 720p',
    poster: '/videos/huss-huss-huss-ai-tpl-poster.jpg',
    category: 'trending',
  },
  {
    id: 'gangnam-style',
    title: 'Gangnam Style AI',
    href: '/gangnam-style-ai',
    description:
      'Upload three photos and watch your people drop into the Gangnam Style music-video template — horse-riding steps, arm choreography, and beat locked in.',
    facts: '3 photos · ~19s landscape · 480p or 720p',
    poster: '/videos/gangnam-style-ai-tpl-poster.jpg',
    category: 'dance',
  },
  {
    id: 'gas-station-dance',
    title: 'Gas Station Dance AI',
    href: '/gas-station-dance-ai',
    description:
      'The gas station dance AI format takes three ordinary photos and drops them into a fifteen-second, three-shot clip filmed on a gas station forecourt at sunset.',
    facts: '3 photos · ~15s · 9:16',
    poster: '/videos/long-trival-tpl-poster.jpg',
    category: 'dance',
  },
  {
    id: 'smalltown-boy',
    title: 'Smalltown Boy Dance',
    href: '/smalltown-boy-dance',
    description:
      'The Smalltown Boy dance is a TikTok challenge built around Bronski Beat\'s 1984 single "Smalltown Boy" — shoulders pulsing, arms swinging, mid-80s attitude.',
    facts: 'Photo swap · viral audio dance · 9:16',
    poster: '/videos/smalltown-boy-dance-tpl-poster.jpg',
    category: 'dance',
  },
  {
    id: 'a2o-lite',
    title: 'A2O Lite AI',
    href: '/a2o-lite-ai',
    description:
      'A2O LITE is the nine-member girl group under A2O Entertainment; this page turns your photos into a short AI dance video that follows that NEON-style duo routine.',
    facts: 'Photos · NEON duo dance · 9:16',
    poster: '/videos/a2o-lite-ai-tpl-poster.jpg',
    category: 'dance',
  },
  {
    id: 'crazy-frog',
    title: 'Crazy Frog AI',
    href: '/crazy-frog-ai',
    description:
      'The Crazy Frog AI chase is a short vertical meme: one character sprints toward the camera while another rides hard behind them.',
    facts: '2 photos · chase meme · 9:16',
    poster: '/videos/crazy-frog-tpl-poster.jpg',
    category: 'memes',
  },
  {
    id: 'shan-shen-bu',
    title: 'Shan Shen Bu',
    href: '/shan-shen-bu',
    description:
      'Shan Shen Bu (闪身步) literally means “dodge-body-step” — a quick sideways slip of the upper body while the feet stay planted, turned into a global short-video meme.',
    facts: '1 photo · flash-step meme · 9:16',
    poster: '/videos/shan-shen-bu-tpl-poster.jpg',
    category: 'memes',
  },
  {
    id: 'zombie-hug',
    title: 'AI Zombie Hug',
    href: '/ai-zombie-hug',
    description:
      'The AI zombie hug is a two-photo AI video trend: someone you love appears as a zombie, you raise a gun and cannot fire — then a hard cut to a warm memory embrace.',
    facts: '2 photos · hug meme · 16:9 or 9:16',
    poster: '/readme/zombie-hug.jpg',
    category: 'memes',
  },
  {
    id: 'enzo-fernandez',
    title: 'Enzo Fernandez AI',
    href: '/enzo-fernandez-ai',
    description:
      "It's a one-photo tool that turns you into a short clip doing Enzo Fernández's famous hands-behind-the-ears celebration — stadium atmosphere included.",
    facts: '1 photo · celebration meme · social-ready',
    poster: '/videos/enzo-fernandez-ai-tpl-poster.jpg',
    category: 'memes',
  },
  {
    id: '58th-floor',
    title: '58th Floor AI Video',
    href: '/58th-floor-ai-video',
    description:
      'Put your faces on the 58th Floor duet: two photos, the teal COLORS studio, one hanging mic, lips synced to the bar.',
    facts: '1–2 photos · teal studio duet · 16:9',
    poster: '/videos/58th-floor-tpl-poster.jpg',
    category: 'scenes',
  },
  {
    id: 'tiny-desk',
    title: 'Tiny Desk AI',
    href: '/tiny-desk-ai',
    description:
      "Teams and friend groups keep squeezing behind a tiny desk to run through The Gap Band's Outstanding — horns, head-bobs, hand claps and all.",
    facts: 'Up to 5 cast photos · desk concert · 9:16',
    poster: '/videos/tiny-desk-ai-tpl-poster.jpg',
    category: 'scenes',
  },
  {
    id: 'kairo-bad-times',
    title: 'Kairo Bad Times',
    href: '/kairo-bad-times',
    description:
      'The Bad Times trend is a completely over-the-top argument with whoever is holding the phone, lip-syncing to “Bad Times” in one continuous take.',
    facts: '1 photo · argument lip-sync · 9:16',
    poster: '/videos/kairo-bad-times-tpl-poster.jpg',
    category: 'scenes',
  },
  {
    id: 'flying-car',
    title: 'Flying Car AI',
    href: '/flying-car-ai',
    description:
      'Upload one photo, keep the flying-car ramp template, and get a short AI video — the viral ramp launch staging without filming a stunt.',
    facts: '1 photo · ramp template · short clip',
    poster: '/videos/flying-car-ai-tpl-poster.jpg',
    category: 'scenes',
  },
  {
    id: 'gta-5-goodbye',
    title: 'GTA 5 Goodbye AI Video',
    href: '/gta-5-goodbye-ai-video',
    description:
      'Upload one photo and get the goodbye clip everyone is posting: the last drive out of a city you have been in since 2013 — fifteen seconds, landscape, ready to post.',
    facts: '1 photo · ~15s · landscape',
    poster: '/videos/gta-5-goodbye-ai-video-tpl-poster.jpg',
    category: 'scenes',
  },
] as const;

export const AI_VIDEO_TEMPLATES_FAQS = [
  {
    question: 'What counts as a video template here?',
    answer:
      'A fixed scene: locked camera move, subject positions and clip length. Most frames are 9:16; a few templates stay landscape. You change who is inside it, not the choreography.',
  },
  {
    question: 'How many photos does a template need?',
    answer:
      'One or two depending on the preset — some dance templates take three. Duo presets replace two people and need two adult photos; Solo presets need one. Full-body or knees-up shots with even light work best.',
  },
  {
    question: 'Do I need the original TikTok clip?',
    answer:
      'No. Fixed templates already have the scene loaded. To be inside your own footage instead, use Object Swap on the homepage.',
  },
  {
    question: 'Is there a subscription?',
    answer:
      'No. Credits are one-time packs from $4.99, and the composer shows the estimate before you generate.',
  },
  {
    question: 'What do I get?',
    answer:
      'An MP4 at 480p or 720p. Most templates export 9:16 for Shorts and Reels; a few (Hotel Lobby, Gangnam Style, 58th Floor, GTA 5 Goodbye) stay landscape. Length is shown in the generator before you pay.',
  },
  {
    question: 'Do the templates include the trend audio?',
    answer:
      'Not guaranteed. Audio can vary by generation — use a track you have the right to publish.',
  },
  {
    question: 'Are these the official templates from the creators?',
    answer:
      'No. Genjutsu AI is independent and unaffiliated with the original creators, TikTok or the platforms these trends spread on.',
  },
  {
    question: 'Can I use a photo of a friend or a celebrity?',
    answer:
      'Only adults 18+ who explicitly agreed to the generation and the publication. No celebrities or public figures.',
  },
  {
    question: 'Which templates are being searched most right now?',
    answer:
      'The hotel lobby dance, the Coldplay kiss cam and In This Town (Huss Huss Huss) — based on Google Keyword Planner data for October 2026.',
  },
  {
    question: 'Does it work on a phone?',
    answer:
      'Yes. Generation runs in the browser — upload from your camera roll, download the MP4, and post.',
  },
] as const;

export const AI_VIDEO_TEMPLATES_COMPARE_ROWS = [
  {
    want: 'The exact trend choreography',
    use: 'A fixed template',
    provide: '1–2 photos',
  },
  {
    want: 'Yourself inside your own clip',
    use: 'Object Swap on the homepage',
    provide: 'your clip + reference photos',
  },
  {
    want: 'A brand-new scene from a photo',
    use: 'Image to Video',
    provide: 'one photo + a motion prompt',
  },
] as const;
