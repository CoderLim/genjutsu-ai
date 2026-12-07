import { createFileRoute } from '@tanstack/react-router';

import { getAuth } from '@/core/auth';
import {
  assertGenerationId,
  getGenjutsuTaskById,
  getGenjutsuTaskByRequestId,
  parseGenjutsuTaskInfo,
  recordGenjutsuProviderStatusError,
  refundGenjutsuGeneration,
  settleGenjutsuGeneration,
} from '@/modules/genjutsu/billing';
import {
  copyGenjutsuE2EStorageObject,
  isGenjutsuE2EMockEnabled,
  readGenjutsuE2EVideoKey,
} from '@/modules/genjutsu/e2e-mock';
import {
  logGenjutsuProviderFailure,
  providerFailureDebugFields,
  splitProviderFailureError,
} from '@/modules/genjutsu/provider-errors';
import {
  getGenjutsuStatus,
  HiggsfieldHttpError,
  SeeapiSeedanceHttpError,
  SeedanceHttpError,
  VolcengineSeedanceHttpError,
  WavespeedSeedanceHttpError,
} from '@/modules/genjutsu/service';
import {
  getGenjutsuResultKey,
  persistGenjutsuResultToR2,
} from '@/modules/genjutsu/storage';
import { enforceMinIntervalRateLimit } from '@/lib/rate-limit';
import { respData, respErr, respJson } from '@/lib/resp';

function stableResultUrl(generationId: string) {
  return `/api/genjutsu/result/${encodeURIComponent(generationId)}`;
}

function userFacingRefundError(
  result: {
    error?: unknown;
    providerError?: unknown;
    providerCode?: unknown;
    errorCode?: unknown;
  } | null
) {
  const storedError =
    typeof result?.error === 'string' ? result.error : 'Generation failed';
  const storedProviderError =
    typeof result?.providerError === 'string' ? result.providerError : null;
  const storedProviderCode =
    typeof result?.providerCode === 'string' ? result.providerCode : null;
  // Prefer re-deriving user copy from the raw dump so copy/policy updates
  // apply on refresh without rewriting stored tasks. Legacy refunds may only
  // have the raw provider string in `error`.
  if (storedProviderError) {
    const failure = splitProviderFailureError(
      storedProviderError,
      storedProviderCode
    );
    return {
      error: failure.error,
      providerError: failure.providerError,
      providerCode: failure.providerCode,
      errorCode: failure.errorCode,
    };
  }
  const failure = splitProviderFailureError(storedError, storedProviderCode);
  return {
    error: failure.error,
    providerError: failure.providerError,
    providerCode: failure.providerCode,
    errorCode: failure.errorCode,
  };
}

async function GET({ request }: { request: Request }) {
  const limited = enforceMinIntervalRateLimit(request, {
    intervalMs: 1_000,
    keyPrefix: 'genjutsu-status',
  });
  if (limited) return limited;

  try {
    const auth = getAuth();
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session?.user) {
      return respErr('Unauthorized', { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const generationIdRaw = searchParams.get('generationId');
    const requestId = searchParams.get('requestId') || '';

    const task = generationIdRaw
      ? await getGenjutsuTaskById({
          generationId: assertGenerationId(generationIdRaw),
          userId: session.user.id,
        })
      : await getGenjutsuTaskByRequestId({
          requestId,
          userId: session.user.id,
        });

    if (!task) {
      return respJson(
        -1,
        'Generation not found',
        { code: 'GENERATION_NOT_FOUND' },
        { status: 404 }
      );
    }

    const parsed = parseGenjutsuTaskInfo(task);

    if (task.status === 'completed') {
      return respData({
        status: 'completed',
        providerStatus: parsed.result?.providerStatus || 'completed',
        videoUrl: stableResultUrl(task.id),
        reservedCredits: task.costCredits || 0,
      });
    }

    if (
      task.status === 'refunded' ||
      task.status === 'refund_review_required'
    ) {
      const failure = userFacingRefundError(parsed.result);
      const needsRefundReview = task.status === 'refund_review_required';
      return respData({
        status: 'failed',
        providerStatus: parsed.result?.providerStatus || 'failed',
        videoUrl: null,
        error: failure.error,
        errorCode: failure.errorCode,
        refundedCredits: needsRefundReview
          ? 0
          : (parsed.result?.refundedCredits ?? task.costCredits ?? 0),
        refundReviewRequired: needsRefundReview || undefined,
        ...providerFailureDebugFields({
          providerError: failure.providerError,
          providerCode: failure.providerCode,
        }),
      });
    }

    if (task.status === 'failed_preflight') {
      return respData({
        status: 'failed',
        providerStatus: 'failed_preflight',
        videoUrl: null,
        error: parsed.result?.error || 'Generation failed before submission',
        errorCode: parsed.result?.errorCode || undefined,
        stage: parsed.result?.stage || undefined,
        reservedCredits: 0,
      });
    }

    if (task.status === 'insufficient_credits') {
      const requiredCredits = Number(parsed.result?.requiredCredits);
      const balance = Number(parsed.result?.balance);
      const hasRequired = Number.isFinite(requiredCredits);
      const hasBalance = Number.isFinite(balance);

      return respData({
        status: 'failed',
        providerStatus: 'insufficient_credits',
        videoUrl: null,
        error:
          hasRequired && hasBalance
            ? `Insufficient credits: need ${requiredCredits}, balance ${balance}`
            : hasRequired
              ? `Insufficient credits: need ${requiredCredits}`
              : 'Insufficient credits',
        requiredCredits: hasRequired ? requiredCredits : undefined,
        balance: hasBalance ? balance : undefined,
        reservedCredits: 0,
      });
    }

    if (
      task.status === 'initiated' ||
      task.status === 'sealing' ||
      task.status === 'ready'
    ) {
      return respData({
        status: 'processing',
        providerStatus: task.status,
        videoUrl: null,
        reservedCredits: 0,
      });
    }

    if (task.status === 'submission_unknown') {
      return respData({
        status: 'processing',
        providerStatus: 'submission_unknown',
        videoUrl: null,
        error:
          'The provider submission result is uncertain. Credits are still reserved to avoid double-spending; do not submit the same generation again.',
        reservedCredits: task.costCredits || 0,
      });
    }

    if (!task.taskId) {
      return respData({
        status: 'processing',
        providerStatus: task.status,
        videoUrl: null,
        reservedCredits: task.costCredits || 0,
      });
    }

    if (isGenjutsuE2EMockEnabled()) {
      const sourceVideoKey = readGenjutsuE2EVideoKey(task.options);
      if (!sourceVideoKey) {
        return respErr('E2E generation is missing its source video key', {
          status: 500,
        });
      }

      const videoKey = getGenjutsuResultKey({
        generationId: task.id,
        userId: session.user.id,
      });
      copyGenjutsuE2EStorageObject(sourceVideoKey, videoKey);

      const settled = await settleGenjutsuGeneration({
        generationId: task.id,
        userId: session.user.id,
        providerStatus: 'completed',
        videoKey,
      });

      if (settled?.status !== 'completed') {
        const needsRefundReview = settled?.status === 'refund_review_required';
        return respData({
          status:
            settled?.status === 'refunded' || needsRefundReview
              ? 'failed'
              : 'processing',
          refundReviewRequired: needsRefundReview || undefined,
          providerStatus: settled?.status || 'processing',
          videoUrl: null,
          reservedCredits: task.costCredits || 0,
        });
      }

      return respData({
        status: 'completed',
        providerStatus: 'completed',
        videoUrl: stableResultUrl(task.id),
        reservedCredits: task.costCredits || 0,
      });
    }

    let provider;
    try {
      provider = await getGenjutsuStatus({
        provider: task.provider || 'higgsfield',
        model: task.model,
        requestId: task.taskId,
      });
    } catch (error: any) {
      const providerStatus =
        error instanceof HiggsfieldHttpError ||
        error instanceof SeedanceHttpError ||
        error instanceof VolcengineSeedanceHttpError ||
        error instanceof SeeapiSeedanceHttpError ||
        error instanceof WavespeedSeedanceHttpError
          ? `http_${error.status}`
          : 'status_error';
      const failure = splitProviderFailureError(
        error?.message || 'Provider status request failed',
        error instanceof VolcengineSeedanceHttpError ||
          error instanceof SeeapiSeedanceHttpError ||
          error instanceof WavespeedSeedanceHttpError
          ? error.code
          : undefined
      );
      logGenjutsuProviderFailure({
        stage: 'status_poll',
        generationId: task.id,
        providerStatus,
        errorCode: failure.errorCode,
        providerCode: failure.providerCode,
        providerError: failure.providerError,
      });
      await recordGenjutsuProviderStatusError({
        generationId: task.id,
        userId: session.user.id,
        providerStatus,
        error: failure.error,
        providerError: failure.providerError,
      }).catch(() => undefined);
      throw error;
    }

    if (provider.status === 'completed' && provider.videoUrl) {
      const durable = await persistGenjutsuResultToR2({
        generationId: task.id,
        userId: session.user.id,
        sourceUrl: provider.videoUrl,
      });

      const settled = await settleGenjutsuGeneration({
        generationId: task.id,
        userId: session.user.id,
        providerStatus: provider.providerStatus,
        videoKey: durable.videoKey,
        providerUsage:
          'providerUsage' in provider ? provider.providerUsage : undefined,
      });

      if (settled?.status === 'completed') {
        return respData({
          ...provider,
          videoUrl: stableResultUrl(task.id),
          reservedCredits: task.costCredits || 0,
        });
      }

      const settledParsed = settled ? parseGenjutsuTaskInfo(settled) : null;
      const needsRefundReview = settled?.status === 'refund_review_required';
      const refundFailure =
        settled?.status === 'refunded' || needsRefundReview
          ? userFacingRefundError(settledParsed?.result)
          : null;
      return respData({
        status: refundFailure ? 'failed' : 'processing',
        refundReviewRequired: needsRefundReview || undefined,
        providerStatus:
          settledParsed?.result?.providerStatus ||
          settled?.status ||
          'processing',
        videoUrl: null,
        error: refundFailure?.error ?? settledParsed?.result?.error,
        errorCode: refundFailure?.errorCode,
        reservedCredits: task.costCredits || 0,
        refundedCredits:
          settled?.status === 'refunded'
            ? (settledParsed?.result?.refundedCredits ??
              settled.costCredits ??
              0)
            : undefined,
        ...(refundFailure
          ? providerFailureDebugFields({
              providerError: refundFailure.providerError,
              providerCode: refundFailure.providerCode,
            })
          : {}),
      });
    }

    if (provider.status === 'failed') {
      const failure = splitProviderFailureError(
        provider.error || 'Generation failed',
        'errorCode' in provider ? provider.errorCode : undefined
      );
      logGenjutsuProviderFailure({
        stage: 'status_provider_failed',
        generationId: task.id,
        providerStatus: provider.providerStatus,
        errorCode: failure.errorCode,
        providerCode: failure.providerCode,
        providerError: failure.providerError,
      });
      const refunded = await refundGenjutsuGeneration({
        generationId: task.id,
        userId: session.user.id,
        providerStatus: provider.providerStatus,
        error: failure.error,
        providerError: failure.providerError,
        providerCode: failure.providerCode,
        errorCode: failure.errorCode,
      });

      if (refunded?.status === 'completed') {
        const completed = parseGenjutsuTaskInfo(refunded);
        return respData({
          status: 'completed',
          providerStatus: completed.result?.providerStatus || 'completed',
          videoUrl: stableResultUrl(refunded.id),
          reservedCredits: refunded.costCredits || 0,
        });
      }

      return respData({
        status: 'failed',
        providerStatus: provider.providerStatus,
        videoUrl: null,
        error: failure.error,
        errorCode: failure.errorCode,
        refundedCredits:
          refunded?.status === 'refunded' ? refunded.costCredits : 0,
        refundReviewRequired:
          refunded?.status === 'refund_review_required' || undefined,
        ...providerFailureDebugFields({
          providerError: failure.providerError,
          providerCode: failure.providerCode,
        }),
      });
    }

    return respData({
      ...provider,
      reservedCredits: task.costCredits || 0,
    });
  } catch (error: any) {
    console.error('genjutsu status failed:', error);
    return respErr(error?.message || 'Failed to get generation status', {
      status: 400,
    });
  }
}

export const Route = createFileRoute('/api/genjutsu/status')({
  server: {
    handlers: { GET },
  },
});
