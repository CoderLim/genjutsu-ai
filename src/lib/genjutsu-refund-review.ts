import { ApiError } from '@/lib/api-client';
import { m } from '@/paraglide/messages.js';

export interface GenjutsuRefundOutcome {
  refundedCredits?: number;
  refundReviewRequired?: boolean;
}

export function withGenjutsuRefundReviewMessage(
  message: string,
  source: GenjutsuRefundOutcome | ApiError
): string {
  const payload = source instanceof ApiError ? source.data : source;
  if (
    payload &&
    typeof payload === 'object' &&
    'refundReviewRequired' in payload &&
    payload.refundReviewRequired === true
  ) {
    return m['genjutsu.error.refund_pending_review']({ message });
  }
  return message;
}
