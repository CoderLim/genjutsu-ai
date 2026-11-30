import type { GenjutsuProviderTarget } from '@/modules/genjutsu/types';
import { resolveProductProviderTarget } from '@/modules/genjutsu/workflow';

import {
  IN_THIS_TOWN_AI_VIDEO_MODE,
  IN_THIS_TOWN_AI_VIDEO_PRODUCT_ID,
} from './constants';

export class InThisTownAiVideoProviderBindingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InThisTownAiVideoProviderBindingError';
  }
}

/** Resolve this product's server-owned model pin (independent of homepage env). */
export function resolveInThisTownAiVideoProviderTarget(): GenjutsuProviderTarget {
  return resolveProductProviderTarget(
    IN_THIS_TOWN_AI_VIDEO_PRODUCT_ID,
    IN_THIS_TOWN_AI_VIDEO_MODE
  );
}

/**
 * Persisted attempts keep the provider/model they were created with.
 * Require the fixed Light model for this new product.
 */
export function assertInThisTownAiVideoProviderBinding(
  provider: unknown,
  model: unknown
) {
  if (
    typeof provider !== 'string' ||
    !provider.trim() ||
    typeof model !== 'string' ||
    !model.trim()
  ) {
    throw new InThisTownAiVideoProviderBindingError(
      'In This Town AI Video task is missing a provider/model binding'
    );
  }
  if (
    provider !== resolveInThisTownAiVideoProviderTarget().provider ||
    model !== resolveInThisTownAiVideoProviderTarget().model
  ) {
    throw new InThisTownAiVideoProviderBindingError(
      `In This Town AI Video does not support persisted provider/model (${String(provider)} / ${String(model)})`
    );
  }
}
