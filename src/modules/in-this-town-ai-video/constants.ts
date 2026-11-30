import type { HiggsfieldSeedanceAspectRatio } from '@/modules/genjutsu/seedance-higgsfield';
import type { GenjutsuMode } from '@/modules/genjutsu/types';
import { IN_THIS_TOWN_AI_VIDEO_PRODUCT } from '@/modules/genjutsu/workflow';

export const IN_THIS_TOWN_AI_VIDEO_PRODUCT_ID = IN_THIS_TOWN_AI_VIDEO_PRODUCT;

export const IN_THIS_TOWN_AI_VIDEO_MODE: GenjutsuMode = 'objects-swap';

/** Preview plays the same R2 object seal uses (signed via API). */
export const IN_THIS_TOWN_AI_VIDEO_TEMPLATE_PATH = `/api/genjutsu/template?product=${IN_THIS_TOWN_AI_VIDEO_PRODUCT_ID}`;
export const IN_THIS_TOWN_AI_VIDEO_TEMPLATE_DISPLAY_PATH =
  '/videos/huss-huss-huss-ai-tpl.mp4';
export const IN_THIS_TOWN_AI_VIDEO_TEMPLATE_POSTER_PATH =
  '/videos/huss-huss-huss-ai-tpl-poster.jpg';

/** ffprobe duration of public/videos/huss-huss-huss-ai-tpl.mp4 */
export const IN_THIS_TOWN_AI_VIDEO_TEMPLATE_DURATION_SECONDS = 16.624036;

export const IN_THIS_TOWN_AI_VIDEO_ASPECT_RATIO: HiggsfieldSeedanceAspectRatio =
  '9:16';

export const IN_THIS_TOWN_AI_VIDEO_RESOLUTIONS = ['480p', '720p'] as const;
export type InThisTownAiVideoResolution =
  (typeof IN_THIS_TOWN_AI_VIDEO_RESOLUTIONS)[number];
export const IN_THIS_TOWN_AI_VIDEO_DEFAULT_RESOLUTION: InThisTownAiVideoResolution =
  '480p';

export function isInThisTownAiVideoResolution(
  value: unknown
): value is InThisTownAiVideoResolution {
  return value === '480p' || value === '720p';
}

export const IN_THIS_TOWN_AI_VIDEO_DEFAULT_PROMPT = [
  'ORIGINAL SUBJECT CUES (identify who to replace; do NOT copy these looks onto the replacements):',
  '- Person A: man on the left — short dark hair, glasses, oversized white t-shirt, long pearl/bead necklace, baggy white track pants with red side stripes.',
  '- Person B: woman on the right — short dark hair with bangs, high-collared grey wool coat over grey pleated mini skirt with belt, black sheer tights, bulky black buckled platform boots.',
  '',
  'ROLE MAPPING (same two identities for the whole clip):',
  '- Person A → @Image 1 (left dancer).',
  '- Person B → @Image 2 (right dancer).',
  '',
  'SHOT BEAT (same two people throughout):',
  '1) Low-angle full-body studio shot — both face camera / each other and start the synced dance.',
  '2) Energetic choreography continues — arm gestures, steps, smiles; keep left/right roles.',
  '3) Mid-clip turn: both face away showing backs, then turn back to camera for the finish.',
  '',
  'Preserve low camera angle, studio mirrors, hanging black ceiling straps, bright lighting, polished floor reflections, and timing. Use only these authorized likenesses.',
].join('\n');
export const LEGACY_IN_THIS_TOWN_AI_VIDEO_PROMPTS = [] as const;
