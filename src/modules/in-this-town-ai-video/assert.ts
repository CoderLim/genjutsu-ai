import {
  getInThisTownAiVideoCastModeForPrompt,
  getInThisTownAiVideoImageCount,
  getInThisTownAiVideoPrompt,
  IN_THIS_TOWN_AI_VIDEO_ASPECT_RATIO,
  IN_THIS_TOWN_AI_VIDEO_DEFAULT_CAST_MODE,
  IN_THIS_TOWN_AI_VIDEO_DUO_PROMPT,
  IN_THIS_TOWN_AI_VIDEO_MODE,
  IN_THIS_TOWN_AI_VIDEO_PRODUCT_ID,
  IN_THIS_TOWN_AI_VIDEO_SOLO_PROMPT,
  isInThisTownAiVideoCastMode,
  isInThisTownAiVideoResolution,
  LEGACY_IN_THIS_TOWN_AI_VIDEO_PROMPTS,
  type InThisTownAiVideoCastMode,
} from './constants';

const ALLOWED_PROMPTS = new Set<string>([
  IN_THIS_TOWN_AI_VIDEO_SOLO_PROMPT,
  IN_THIS_TOWN_AI_VIDEO_DUO_PROMPT,
  ...LEGACY_IN_THIS_TOWN_AI_VIDEO_PROMPTS,
]);

export class InThisTownAiVideoPreflightError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InThisTownAiVideoPreflightError';
  }
}

type TaskOptions = {
  product?: unknown;
  mode?: unknown;
  prompt?: unknown;
  imageKeys?: unknown;
  contentTypes?: unknown;
  contentLengths?: unknown;
  useDefaultTemplate?: unknown;
  aspectRatio?: unknown;
  resolution?: unknown;
  preview?: unknown;
  videoKey?: unknown;
  /** Persisted cast mode (`solo` | `duo`) via upload-url `preset`. */
  preset?: unknown;
};

export function isAllowedInThisTownAiVideoPrompt(
  value: unknown
): value is string {
  return typeof value === 'string' && ALLOWED_PROMPTS.has(value);
}

export function resolveInThisTownAiVideoCastMode(
  options: TaskOptions | null | undefined
): InThisTownAiVideoCastMode {
  if (isInThisTownAiVideoCastMode(options?.preset)) {
    return options.preset;
  }
  const fromPrompt = getInThisTownAiVideoCastModeForPrompt(options?.prompt);
  if (fromPrompt) return fromPrompt;
  return IN_THIS_TOWN_AI_VIDEO_DEFAULT_CAST_MODE;
}

/**
 * Server-side product lock.
 *
 * Full run: fixed server R2 template (`useDefaultTemplate`), 1 image (solo) or
 * 2 images (duo), fixed prompt for that cast + 9:16 aspect.
 * Preview: trimmed ≤4s clip at 480p + the cast's reference image(s).
 */
export function assertInThisTownAiVideoInputs(options: TaskOptions | null) {
  if (!options || options.product !== IN_THIS_TOWN_AI_VIDEO_PRODUCT_ID) {
    throw new InThisTownAiVideoPreflightError(
      'In This Town AI Video generation is missing its product binding'
    );
  }

  if (options.mode != null && options.mode !== IN_THIS_TOWN_AI_VIDEO_MODE) {
    throw new InThisTownAiVideoPreflightError(
      'In This Town AI Video only supports objects-swap'
    );
  }

  if (!isAllowedInThisTownAiVideoPrompt(options.prompt)) {
    throw new InThisTownAiVideoPreflightError(
      'In This Town AI Video prompt does not match the fixed product prompt'
    );
  }

  const castMode = resolveInThisTownAiVideoCastMode(options);
  if (options.prompt !== getInThisTownAiVideoPrompt(castMode)) {
    throw new InThisTownAiVideoPreflightError(
      'In This Town AI Video prompt does not match the selected cast mode'
    );
  }

  if (options.aspectRatio !== IN_THIS_TOWN_AI_VIDEO_ASPECT_RATIO) {
    throw new InThisTownAiVideoPreflightError(
      'In This Town AI Video requires a fixed 9:16 aspect ratio'
    );
  }

  if (
    options.resolution != null &&
    !isInThisTownAiVideoResolution(options.resolution)
  ) {
    throw new InThisTownAiVideoPreflightError(
      'In This Town AI Video only supports 480p and 720p'
    );
  }

  const imageKeys = Array.isArray(options.imageKeys) ? options.imageKeys : [];
  const contentTypes = Array.isArray(options.contentTypes)
    ? options.contentTypes
    : [];
  const contentLengths = Array.isArray(options.contentLengths)
    ? options.contentLengths
    : [];
  const expectedImages = getInThisTownAiVideoImageCount(castMode);
  const isPreview = options.preview === true;

  if (isPreview) {
    if (options.useDefaultTemplate === true) {
      throw new InThisTownAiVideoPreflightError(
        'In This Town AI Video preview must upload a trimmed template clip'
      );
    }
    if (typeof options.videoKey !== 'string' || !options.videoKey) {
      throw new InThisTownAiVideoPreflightError(
        'In This Town AI Video preview is missing the trimmed template video'
      );
    }
    if (options.resolution != null && options.resolution !== '480p') {
      throw new InThisTownAiVideoPreflightError(
        'In This Town AI Video preview must use 480p resolution'
      );
    }
    if (imageKeys.length !== expectedImages) {
      throw new InThisTownAiVideoPreflightError(
        castMode === 'duo'
          ? 'In This Town AI Video duo preview requires exactly two reference images'
          : 'In This Town AI Video solo preview requires exactly one reference image'
      );
    }
    const expectedUploads = expectedImages + 1;
    if (
      contentTypes.length !== expectedUploads ||
      contentLengths.length !== expectedUploads
    ) {
      throw new InThisTownAiVideoPreflightError(
        castMode === 'duo'
          ? 'In This Town AI Video duo preview expects one trimmed video plus two reference images'
          : 'In This Town AI Video solo preview expects one trimmed video plus one reference image'
      );
    }
    const videoType = contentTypes[0];
    if (typeof videoType !== 'string' || !videoType.startsWith('video/')) {
      throw new InThisTownAiVideoPreflightError(
        'In This Town AI Video preview source must be a video'
      );
    }
    for (let i = 1; i < expectedUploads; i += 1) {
      const type = contentTypes[i];
      if (typeof type !== 'string' || !type.startsWith('image/')) {
        throw new InThisTownAiVideoPreflightError(
          'In This Town AI Video references must be images'
        );
      }
    }
    return;
  }

  if (options.useDefaultTemplate !== true) {
    throw new InThisTownAiVideoPreflightError(
      'In This Town AI Video must use the server-controlled template'
    );
  }

  if (imageKeys.length !== expectedImages) {
    throw new InThisTownAiVideoPreflightError(
      castMode === 'duo'
        ? 'In This Town AI Video duo requires exactly two reference images'
        : 'In This Town AI Video solo requires exactly one reference image'
    );
  }

  if (
    contentTypes.length !== expectedImages ||
    contentLengths.length !== expectedImages
  ) {
    throw new InThisTownAiVideoPreflightError(
      castMode === 'duo'
        ? 'In This Town AI Video duo expects exactly two reference images (template is server-owned)'
        : 'In This Town AI Video solo expects exactly one reference image (template is server-owned)'
    );
  }

  for (const type of contentTypes) {
    if (typeof type !== 'string' || !type.startsWith('image/')) {
      throw new InThisTownAiVideoPreflightError(
        'In This Town AI Video references must be images'
      );
    }
  }
}
