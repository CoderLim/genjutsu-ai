import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test, type TestContext } from 'node:test';

import { refundD1GenjutsuTask } from './d1-refund';

const require = createRequire(import.meta.url);
const { Miniflare } = createRequire(require.resolve('wrangler/package.json'))(
  'miniflare'
);

const detail = JSON.stringify([
  { creditId: 'a', creditsConsumed: 34 },
  { creditId: 'b', creditsConsumed: 782 },
]);

async function setup(t: TestContext) {
  const mf = new Miniflare({
    modules: true,
    script: 'export default { fetch() { return new Response("ok"); } }',
    d1Databases: ['DB'],
  });
  t.after(() => mf.dispose());
  const db = await mf.getD1Database('DB');
  await db.batch([
    db.prepare(`CREATE TABLE ai_task (id TEXT PRIMARY KEY, user_id TEXT,
      scene TEXT, status TEXT, credit_id TEXT, cost_credits INTEGER,
      task_result TEXT, updated_at INTEGER)`),
    db.prepare(`CREATE TABLE credit (id TEXT PRIMARY KEY, user_id TEXT,
      transaction_type TEXT, status TEXT, credits INTEGER, remaining_credits INTEGER,
      consumed_detail TEXT, metadata TEXT, updated_at INTEGER)`),
    db.prepare(`INSERT INTO ai_task VALUES
      ('task', 'user', 'genjutsu', 'submitted', 'debit', 816, NULL, 1)`),
    db
      .prepare(
        `INSERT INTO credit VALUES
      ('a', 'user', 'grant', 'active', 850, 0, NULL, NULL, 1),
      ('b', 'user', 'grant', 'active', 850, 68, NULL, NULL, 1),
      ('debit', 'user', 'consume', 'active', -816, 0, ?, '{"keep":1}', 1)`
      )
      .bind(detail),
  ]);
  const refund = (legacyRefundClaim?: string) =>
    refundD1GenjutsuTask(db, {
      generationId: 'task',
      userId: 'user',
      result: { error: 'Provider rejected generation', providerCode: '400' },
      legacyRefundClaim,
    });
  const ledger = async () =>
    (
      await db
        .prepare(
          "SELECT remaining_credits AS balance FROM credit WHERE id IN ('a', 'b') ORDER BY id"
        )
        .all()
    ).results.map((row: { balance: number }) => row.balance);
  const task = () => db.prepare('SELECT * FROM ai_task').first();
  const debit = () =>
    db.prepare("SELECT * FROM credit WHERE id='debit'").first();
  return { db, refund, ledger, task, debit };
}

test('concurrent and repeated D1 refunds restore both grants exactly once', async (t) => {
  const { refund, ledger, task, debit } = await setup(t);
  await Promise.all([refund(), refund()]);
  const after = await task();
  await refund();
  assert.deepEqual(await task(), after);
  assert.equal(after.status, 'refunded');
  assert.equal(JSON.parse(after.task_result).refundedCredits, 816);
  assert.deepEqual(await ledger(), [34, 850]);
  assert.equal((await debit()).status, 'deleted');
  assert.equal(JSON.parse((await debit()).metadata).keep, 1);
});

test('a failure after restoring grants rolls back every write', async (t) => {
  const { db, refund, ledger, task, debit } = await setup(t);
  await db
    .prepare(
      `CREATE TRIGGER fail_refund BEFORE UPDATE ON ai_task
    WHEN NEW.status = 'refunded' BEGIN SELECT RAISE(ABORT, 'test'); END`
    )
    .run();
  await assert.rejects(refund());
  assert.equal((await task()).status, 'submitted');
  assert.equal((await debit()).status, 'active');
  assert.deepEqual(await ledger(), [0, 68]);
  await db.prepare('DROP TRIGGER fail_refund').run();
  await refund();
  assert.deepEqual(await ledger(), [34, 850]);
});

test('completed tasks and unmatched claims leave the ledger alone', async (t) => {
  const { db, refund, ledger, task } = await setup(t);
  await db.prepare("UPDATE ai_task SET status = 'completed'").run();
  await refund();
  assert.equal((await task()).status, 'completed');
  assert.deepEqual(await ledger(), [0, 68]);
});

test('legacy active debit can be reclaimed only with the expected claim', async (t) => {
  const { db, refund, ledger, task } = await setup(t);
  await db
    .prepare("UPDATE ai_task SET status='refunding', task_result=?")
    .bind(JSON.stringify({ refundClaim: 'old' }))
    .run();
  await refund();
  await refund('wrong');
  assert.equal((await task()).status, 'refunding');
  assert.deepEqual(await ledger(), [0, 68]);
  await refund('old');
  assert.equal((await task()).status, 'refunded');
  assert.deepEqual(await ledger(), [34, 850]);
});

test('legacy deleted debit and manual grant are never credited again', async (t) => {
  const { db, refund, ledger, task } = await setup(t);
  await db
    .prepare("UPDATE ai_task SET status='refunding', task_result=?")
    .bind(JSON.stringify({ refundClaim: 'old' }))
    .run();
  await db.prepare("UPDATE credit SET status='deleted' WHERE id='debit'").run();
  await db
    .prepare(
      "INSERT INTO credit VALUES ('manual', 'user', 'grant', 'active', 816, 816, NULL, NULL, 2)"
    )
    .run();
  await refund();
  await refund('old');
  assert.equal((await task()).status, 'refund_review_required');
  assert.deepEqual(await ledger(), [0, 68]);
  assert.equal(
    await db
      .prepare("SELECT remaining_credits FROM credit WHERE id='manual'")
      .first('remaining_credits'),
    816
  );
});

test('missing, invalid, mismatched, and foreign debit details require review', async (t) => {
  const { db, refund, ledger, task, debit } = await setup(t);
  for (const value of [
    null,
    'bad json',
    '{}',
    '[null]',
    '[{"creditId":"a","creditsConsumed":815}]',
    '[{"creditId":"foreign","creditsConsumed":816}]',
  ]) {
    await db
      .prepare("UPDATE ai_task SET status='submitted', task_result=NULL")
      .run();
    await db
      .prepare("UPDATE credit SET consumed_detail=? WHERE id='debit'")
      .bind(value)
      .run();
    await refund();
    assert.equal((await task()).status, 'refund_review_required');
    assert.equal(
      JSON.parse((await task()).task_result).refundedCredits,
      undefined
    );
    assert.equal((await debit()).status, 'active');
    assert.deepEqual(await ledger(), [0, 68]);
  }
});

test('a zero-cost task with no debit can be finalized', async (t) => {
  const { db, refund, ledger, task } = await setup(t);
  await db.prepare('UPDATE ai_task SET cost_credits=0, credit_id=NULL').run();
  await refund();
  assert.equal((await task()).status, 'refunded');
  assert.equal(JSON.parse((await task()).task_result).refundedCredits, 0);
  assert.deepEqual(await ledger(), [0, 68]);
});
