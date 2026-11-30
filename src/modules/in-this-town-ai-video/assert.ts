import {
  IN_THIS_TOWN_AI_VIDEO_ASPECT_RATIO,
  IN_THIS_TOWN_AI_VIDEO_DEFAULT_PROMPT,
  IN_THIS_TOWN_AI_VIDEO_MODE,
  IN_THIS_TOWN_AI_VIDEO_PRODUCT_ID,
  isInThisTownAiVideoResolution,
  LEGACY_IN_THIS_TOWN_AI_VIDEO_PROMPTS,
} from './constants';

const ALLOWED_PROMPTS = new Set<string>([
  IN_THIS_TOWN_AI_VIDEO_DEFAULT_PROMPT,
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
};

export function isAllowedInThisTownAiVideoPrompt(
  value: unknown
): value is string {
  return typeof value === 'string' && ALLOWED_PROMPTS.has(value);
}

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
    if (imageKeys.length !== 2) {
      throw new InThisTownAiVideoPreflightError(
        'In This Town AI Video preview requires exactly two reference images'
      );
    }
    if (contentTypes.length !== 3 || contentLengths.length !== 3) {
      throw new InThisTownAiVideoPreflightError(
        'In This Town AI Video preview expects one trimmed video plus two reference images'
      );
    }
    const videoType = contentTypes[0];
    if (typeof videoType !== 'string' || !videoType.startsWith('video/')) {
      throw new InThisTownAiVideoPreflightError(
        'In This Town AI Video preview source must be a video'
      );
    }
    for (let i = 1; i < 3; i += 1) {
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

  if (imageKeys.length !== 2) {
    throw new InThisTownAiVideoPreflightError(
      'In This Town AI Video requires exactly two reference images'
    );
  }

  if (contentTypes.length !== 2 || contentLengths.length !== 2) {
    throw new InThisTownAiVideoPreflightError(
      'In This Town AI Video expects exactly two reference images (template is server-owned)'
    );
  }

  for (let i = 0; i < 2; i += 1) {
    const type = contentTypes[i];
    if (typeof type !== 'string' || !type.startsWith('image/')) {
      throw new InThisTownAiVideoPreflightError(
        'In This Town AI Video references must be images'
      );
    }
  }
}
