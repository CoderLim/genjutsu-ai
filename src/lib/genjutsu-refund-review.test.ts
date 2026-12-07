import assert from 'node:assert/strict';
import test from 'node:test';

import { ApiError } from './api-client';
import { withGenjutsuRefundReviewMessage } from './genjutsu-refund-review';

const pending = 'Your credit refund is pending review.';

test('submission errors explain pending review without altering diagnostics', () => {
  const data = {
    code: 'PROVIDER_FAILED',
    providerError: 'Provider details',
    refundReviewRequired: true,
    refundedCredits: 0,
  };
  const cause = new ApiError(-1, 'Generation failed.', data);

  assert.equal(
    withGenjutsuRefundReviewMessage(cause.message, cause),
    `Generation failed. ${pending}`
  );
  assert.equal(cause.message, 'Generation failed.');
  assert.deepEqual(cause.data, data);
});

test('status failures keep actionable copy and explain pending review', () => {
  assert.equal(
    withGenjutsuRefundReviewMessage('Try a front-facing photo.', {
      refundReviewRequired: true,
      refundedCredits: 0,
    }),
    `Try a front-facing photo. ${pending}`
  );
});

test('successful refunds and ordinary failures keep their original copy', () => {
  for (const source of [
    { refundedCredits: 816 },
    { refundReviewRequired: false, refundedCredits: 0 },
    new ApiError(-1, 'Generation failed.', { code: 'PROVIDER_FAILED' }),
    new ApiError(-1, 'Generation failed.', { refundReviewRequired: 'true' }),
  ]) {
    assert.equal(
      withGenjutsuRefundReviewMessage('Generation failed.', source),
      'Generation failed.'
    );
  }
});
