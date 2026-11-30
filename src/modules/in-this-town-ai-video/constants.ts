import type { HiggsfieldSeedanceAspectRatio } from '@/modules/genjutsu/seedance-higgsfield';
import type { GenjutsuMode } from '@/modules/genjutsu/types';
import { IN_THIS_TOWN_AI_VIDEO_PRODUCT } from '@/modules/genjutsu/workflow';

export const IN_THIS_TOWN_AI_VIDEO_PRODUCT_ID = IN_THIS_TOWN_AI_VIDEO_PRODUCT;

export const IN_THIS_TOWN_AI_VIDEO_MODE: GenjutsuMode = 'objects-swap';

/** Duo = studio two-person; solo = station one-person. Default duo. */
export const IN_THIS_TOWN_AI_VIDEO_CAST_MODES = ['solo', 'duo'] as const;
export type InThisTownAiVideoCastMode =
  (typeof IN_THIS_TOWN_AI_VIDEO_CAST_MODES)[number];
export const IN_THIS_TOWN_AI_VIDEO_DEFAULT_CAST_MODE: InThisTownAiVideoCastMode =
  'duo';

export function isInThisTownAiVideoCastMode(
  value: unknown
): value is InThisTownAiVideoCastMode {
  return value === 'solo' || value === 'duo';
}

export function getInThisTownAiVideoImageCount(
  castMode: InThisTownAiVideoCastMode
): 1 | 2 {
  return castMode === 'duo' ? 2 : 1;
}

/** R2-backed URL used by seal/generate (and optional diagnostics). */
export function getInThisTownAiVideoTemplateApiPath(
  castMode: InThisTownAiVideoCastMode = IN_THIS_TOWN_AI_VIDEO_DEFAULT_CAST_MODE
) {
  return `/api/genjutsu/template?product=${IN_THIS_TOWN_AI_VIDEO_PRODUCT_ID}&cast=${encodeURIComponent(castMode)}`;
}

/** @deprecated Prefer getInThisTownAiVideoTemplateApiPath(castMode). */
export const IN_THIS_TOWN_AI_VIDEO_TEMPLATE_PATH =
  getInThisTownAiVideoTemplateApiPath('duo');

/**
 * Same-origin page demo — do not gate Generate on the R2 redirect player.
 * Seal/generate still use the R2 key via /api/genjutsu/*.
 */
export const IN_THIS_TOWN_AI_VIDEO_DUO_TEMPLATE_DISPLAY_PATH =
  '/videos/huss-huss-huss-ai-tpl.mp4';
export const IN_THIS_TOWN_AI_VIDEO_DUO_TEMPLATE_POSTER_PATH =
  '/videos/huss-huss-huss-ai-tpl-poster.jpg';

export const IN_THIS_TOWN_AI_VIDEO_SOLO_TEMPLATE_DISPLAY_PATH =
  '/videos/in-this-town-ai-video-solo-tpl.mp4';
export const IN_THIS_TOWN_AI_VIDEO_SOLO_TEMPLATE_POSTER_PATH =
  '/videos/in-this-town-ai-video-solo-tpl-poster.jpg';

/** @deprecated Prefer getInThisTownAiVideoTemplateDisplayPath('duo'). */
export const IN_THIS_TOWN_AI_VIDEO_TEMPLATE_DISPLAY_PATH =
  IN_THIS_TOWN_AI_VIDEO_DUO_TEMPLATE_DISPLAY_PATH;
/** @deprecated Prefer getInThisTownAiVideoTemplatePosterPath('duo'). */
export const IN_THIS_TOWN_AI_VIDEO_TEMPLATE_POSTER_PATH =
  IN_THIS_TOWN_AI_VIDEO_DUO_TEMPLATE_POSTER_PATH;

/** ffprobe duration of public/videos/huss-huss-huss-ai-tpl.mp4 */
export const IN_THIS_TOWN_AI_VIDEO_DUO_TEMPLATE_DURATION_SECONDS = 16.624036;
/** ffprobe duration of public/videos/in-this-town-ai-video-solo-tpl.mp4 */
export const IN_THIS_TOWN_AI_VIDEO_SOLO_TEMPLATE_DURATION_SECONDS = 17.741375;

/** @deprecated Prefer getInThisTownAiVideoTemplateDurationSeconds(castMode). */
export const IN_THIS_TOWN_AI_VIDEO_TEMPLATE_DURATION_SECONDS =
  IN_THIS_TOWN_AI_VIDEO_DUO_TEMPLATE_DURATION_SECONDS;

export function getInThisTownAiVideoTemplateDurationSeconds(
  castMode: InThisTownAiVideoCastMode = IN_THIS_TOWN_AI_VIDEO_DEFAULT_CAST_MODE
) {
  return castMode === 'solo'
    ? IN_THIS_TOWN_AI_VIDEO_SOLO_TEMPLATE_DURATION_SECONDS
    : IN_THIS_TOWN_AI_VIDEO_DUO_TEMPLATE_DURATION_SECONDS;
}

export function getInThisTownAiVideoTemplateDisplayPath(
  castMode: InThisTownAiVideoCastMode = IN_THIS_TOWN_AI_VIDEO_DEFAULT_CAST_MODE
) {
  return castMode === 'solo'
    ? IN_THIS_TOWN_AI_VIDEO_SOLO_TEMPLATE_DISPLAY_PATH
    : IN_THIS_TOWN_AI_VIDEO_DUO_TEMPLATE_DISPLAY_PATH;
}

export function getInThisTownAiVideoTemplatePosterPath(
  castMode: InThisTownAiVideoCastMode = IN_THIS_TOWN_AI_VIDEO_DEFAULT_CAST_MODE
) {
  return castMode === 'solo'
    ? IN_THIS_TOWN_AI_VIDEO_SOLO_TEMPLATE_POSTER_PATH
    : IN_THIS_TOWN_AI_VIDEO_DUO_TEMPLATE_POSTER_PATH;
}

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

/**
 * Solo: station-platform dancer (white top, black skirt, plush slippers).
 */
export const IN_THIS_TOWN_AI_VIDEO_SOLO_PROMPT = [
  'Replace the entire foreground dancer in the source video — the young woman with long dark hair, white long-sleeve ribbed top, short black mini skirt, white socks, and oversized red-and-green plush slippers, dancing on a wooden elevated train-station platform with a passing train, overhead fluorescent lights, and people on the opposite platform — with the person from Reference 1.',
  '',
  'This is a COMPLETE PERSON REPLACEMENT, not a clothing change, partial face swap, or identity blend.',
  '',
  'IDENTITY PRIORITY:',
  "Reference 1 is the sole source of the replacement person's identity and physical appearance.",
  '',
  'Recreate their recognizable facial features, eye shape, nose, mouth, jawline, facial proportions, apparent age, natural hairstyle, hairline, skin tone, body proportions, and clothing according to Reference 1.',
  '',
  "The original dancer's face, hairstyle, apparent age, body appearance, and clothing must not carry over into the replacement.",
  '',
  "Do not blend or average the original dancer's identity with Reference 1.",
  '',
  'VIDEO PRESERVATION:',
  'Use the source video only for dance movements, body poses, camera framing, timing, perspective, lighting, and the surrounding station environment (wooden platform planks, tracks, passing train, opposite platform, roof beams, overhead lights).',
  '',
  "Adapt the replacement person's appearance and proportions naturally to the source movements. Prioritize recognizable identity over preserving the original dancer's silhouette.",
  '',
  'Maintain the same replacement identity consistently throughout every frame, including head turns, expressions, facing away from the camera, and motion blur.',
  '',
  'Preserve the background and environment unchanged.',
  '',
  'Ignore unrelated background objects and handheld props appearing only in Reference 1.',
].join('\n');

/**
 * Duo: studio left/right dancers (Huss Huss Huss homepage template).
 */
export const IN_THIS_TOWN_AI_VIDEO_DUO_PROMPT = [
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

/** @deprecated Prefer getInThisTownAiVideoPrompt(castMode). */
export const IN_THIS_TOWN_AI_VIDEO_DEFAULT_PROMPT =
  IN_THIS_TOWN_AI_VIDEO_DUO_PROMPT;

export function getInThisTownAiVideoPrompt(
  castMode: InThisTownAiVideoCastMode = IN_THIS_TOWN_AI_VIDEO_DEFAULT_CAST_MODE
) {
  return castMode === 'solo'
    ? IN_THIS_TOWN_AI_VIDEO_SOLO_PROMPT
    : IN_THIS_TOWN_AI_VIDEO_DUO_PROMPT;
}

export function getInThisTownAiVideoCastModeForPrompt(
  prompt: unknown
): InThisTownAiVideoCastMode | null {
  if (prompt === IN_THIS_TOWN_AI_VIDEO_DUO_PROMPT) return 'duo';
  if (prompt === IN_THIS_TOWN_AI_VIDEO_SOLO_PROMPT) return 'solo';
  return null;
}

export const LEGACY_IN_THIS_TOWN_AI_VIDEO_PROMPTS = [] as const;
