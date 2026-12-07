import type { D1Database } from '@/core/db/d1';
import { getUuid } from '@/lib/hash';

export const GENJUTSU_REFUND_REVIEW = 'refund_review_required';

type RefundInput = {
  generationId: string;
  userId: string;
  result: { error: string; [key: string]: unknown };
  /** Supplied by reconciliation after verifying the legacy claim and manual grants. */
  legacyRefundClaim?: string;
};

// Only parse arrays, including when older consumption rows contain invalid JSON.
const debitDetail = `CASE WHEN json_valid(debit.consumed_detail) THEN
  CASE WHEN json_type(debit.consumed_detail) = 'array'
    THEN debit.consumed_detail ELSE '[]' END ELSE '[]' END`;

const claimRefund = `
  WITH candidate AS (
    SELECT task.id, task.cost_credits, task.credit_id, debit.id AS debit_id,
      ${debitDetail} AS detail
    FROM ai_task AS task
    LEFT JOIN credit AS debit ON debit.id = task.credit_id
      AND debit.user_id = task.user_id AND debit.transaction_type = 'consume'
      AND debit.status = 'active' AND debit.credits = -task.cost_credits
    WHERE task.id = ? AND task.user_id = ? AND task.scene = 'genjutsu'
      AND (
        (? IS NULL AND task.status IN ('reserved', 'submitting', 'submitted', 'submission_unknown'))
        OR (task.status = 'refunding' AND json_valid(task.task_result)
          AND json_extract(CASE WHEN json_valid(task.task_result)
            THEN task.task_result END, '$.refundClaim') = ?)
      )
  ), items AS (
    SELECT item.type,
      json_extract(candidate.detail, item.fullkey || '.creditId') AS grant_id,
      json_extract(candidate.detail, item.fullkey || '.creditsConsumed') AS amount
    FROM candidate, json_each(candidate.detail) AS item
  ), validated AS (
    SELECT id, CASE
      WHEN cost_credits = 0 AND credit_id IS NULL THEN NULL
      WHEN debit_id IS NULL THEN 'debit_not_active_or_mismatched'
      WHEN cost_credits <= 0
        OR (SELECT total(amount) FROM items) <> cost_credits
        OR EXISTS (
          SELECT 1 FROM items LEFT JOIN credit AS grant_credit
            ON grant_credit.id = items.grant_id AND grant_credit.user_id = ?
            AND grant_credit.transaction_type = 'grant'
          WHERE items.type <> 'object' OR typeof(amount) <> 'integer'
            OR amount <= 0 OR grant_credit.id IS NULL
        )
        THEN 'invalid_consumption_detail'
      ELSE NULL END AS review_reason
    FROM candidate
  )
  UPDATE ai_task
    SET status = CASE WHEN validated.review_reason IS NULL
        THEN 'refunding' ELSE '${GENJUTSU_REFUND_REVIEW}' END,
      task_result = CASE WHEN validated.review_reason IS NULL
        THEN json_object('refundClaim', ?)
        ELSE json_set(?, '$.refundReviewReason', validated.review_reason) END,
      updated_at = ?
    FROM validated WHERE ai_task.id = validated.id
`;

const claimedTask = `
  SELECT task.credit_id, task.cost_credits
  FROM ai_task AS task
  WHERE task.id = ? AND task.user_id = ? AND task.scene = 'genjutsu'
    AND task.status = 'refunding'
    AND json_extract(CASE WHEN json_valid(task.task_result)
      THEN task.task_result END, '$.refundClaim') = ?
`;

const revokedDebit = `
  SELECT debit.*
  FROM credit AS debit JOIN claimed ON debit.id = claimed.credit_id
  WHERE debit.user_id = ? AND debit.transaction_type = 'consume'
    AND debit.status = 'deleted'
    AND json_extract(CASE WHEN json_valid(debit.metadata)
      THEN debit.metadata END, '$.refundClaim') = ?
`;

export async function refundD1GenjutsuTask(
  db: D1Database,
  { generationId, userId, result, legacyRefundClaim = undefined }: RefundInput
) {
  const claim = getUuid();
  const now = Date.now();
  const detail = JSON.stringify(result);
  const taskClaimParams = [generationId, userId, claim] as const;
  const debitClaimParams = [userId, claim] as const;

  // A zero-row UPDATE is successful in D1. Every dependent write checks this
  // batch's marker, so another request's claim cannot authorize any write.
  await db.batch([
    db
      .prepare(claimRefund)
      .bind(
        generationId,
        userId,
        legacyRefundClaim ?? null,
        legacyRefundClaim ?? null,
        userId,
        claim,
        detail,
        now
      ),
    db
      .prepare(
        `
      WITH claimed AS (${claimedTask})
      UPDATE credit SET status = 'deleted', updated_at = ?,
        metadata = json_set(CASE WHEN json_valid(metadata) THEN
          CASE WHEN json_type(metadata) = 'object' THEN metadata ELSE '{}' END
          ELSE '{}' END, '$.refundClaim', ?)
      WHERE id = (SELECT credit_id FROM claimed) AND user_id = ?
        AND transaction_type = 'consume' AND status = 'active'
    `
      )
      .bind(...taskClaimParams, now, claim, userId),
    db
      .prepare(
        `
      WITH claimed AS (${claimedTask}), debit AS (${revokedDebit}),
      restored AS (
        SELECT json_extract(item.value, '$.creditId') AS grant_id,
          sum(json_extract(item.value, '$.creditsConsumed')) AS amount
        FROM debit, json_each(debit.consumed_detail) AS item
        GROUP BY grant_id
      )
      UPDATE credit SET remaining_credits = remaining_credits + restored.amount,
        updated_at = ?
      FROM restored WHERE credit.id = restored.grant_id AND credit.user_id = ?
        AND credit.transaction_type = 'grant'
    `
      )
      .bind(...taskClaimParams, ...debitClaimParams, now, userId),
    db
      .prepare(
        `
      WITH claimed AS (${claimedTask}), debit AS (${revokedDebit})
      UPDATE ai_task SET status = 'refunded', updated_at = ?,
        task_result = json_set(?, '$.refundedCredits', (SELECT cost_credits FROM claimed))
      WHERE id = ? AND user_id = ? AND EXISTS (SELECT 1 FROM claimed
        WHERE (cost_credits = 0 AND credit_id IS NULL) OR EXISTS (SELECT 1 FROM debit))
    `
      )
      .bind(
        ...taskClaimParams,
        ...debitClaimParams,
        now,
        detail,
        generationId,
        userId
      ),
  ]);
}
