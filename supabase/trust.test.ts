// Pay, ratings, past jobs, reports and blocking, on the real database files.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { before, beforeEach, test } from 'node:test';

import { PGlite } from '@electric-sql/pglite';

const id = (n: number) => `00000000-0000-0000-0000-00000000000${n}`;
const [SHOP, NEAR, FAR] = [1, 2, 3].map(id);
const LAT = 12.97, LNG = 77.59;
const db = new PGlite();
type State = any;

async function as(who: string, sql: string, args: unknown[] = []): Promise<State> {
  return db.transaction(async (tx) => {
    await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [who]);
    await tx.exec('set local role authenticated');
    return (await tx.query<{ r: State }>(sql, args)).rows[0]?.r;
  });
}
const state = (who: string) => as(who, 'select public.my_state() r');
const live = (who: string, km: number) => as(who, 'select public.my_state(true, $1, $2) r', [LAT + km / 111.2, LNG]);
const post = (worker: string | null = null, skill = 'Cooking') => as(SHOP, `select public.create_job($1, 'Right now', 6, $2, $3, $4) r`, [skill, LAT, LNG, worker]);
const step = (who: string, job: string, s: string, code: string | null = null) => as(who, 'select public.job_step($1, $2, $3) r', [job, s, code]);
const rate = (who: string, job: string, n: number) => as(who, 'select public.rate_job($1, $2) r', [job, n]);
const report = (who: string, job: string, block: boolean) => as(who, `select public.report_job($1, 'Felt unsafe', $2) r`, [job, block]);
const upi = (who: string, u: string) => as(who, 'select public.save_upi($1) r', [u]);

/** Plays a job up to the given stage and gives back its id. */
async function job(until: 'accepted' | 'finished' | 'sent' | 'paid', who = NEAR): Promise<string> {
  await live(who, 0.5);
  const j = (await post(who)).owner.id;
  await as(who, 'select public.answer_offer($1, true) r', [(await state(who)).worker.offer.offer]);
  if (until === 'accepted') return j;
  await step(who, j, 'arrive');
  await step(SHOP, j, 'start', (await state(who)).worker.shift.code);
  await step(who, j, 'finish');
  if (until === 'finished') return j;
  await step(SHOP, j, 'sent');
  if (until === 'paid') await step(who, j, 'got_money');
  return j;
}

before(async () => {
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth; grant usage on schema auth, public to anon, authenticated;
    create table auth.users (id uuid primary key, phone text);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant all on functions to anon, authenticated;`);
  const dir = new URL('./migrations/', import.meta.url);
  for (const f of readdirSync(dir).sort()) await db.exec(readFileSync(new URL(f, dir), 'utf8'));
  for (const n of [1, 2, 3]) await db.query('insert into auth.users values ($1, $2)', [id(n), `91900000000${n}`]);
  await as(SHOP, `select public.save_shop('Shop', '1 Road', 150) r`);
  for (const [w, name] of [[NEAR, 'Near'], [FAR, 'Far']]) await as(w, `select public.save_worker($1, '1990-01-01', '{Cooking}') r`, [name]);
});
beforeEach(async () => {
  await db.exec('delete from public.jobs; delete from public.reports; delete from public.blocks; update public.workers set is_live = false, seen_at = null, upi_id = null');
});

test('a UPI ID is checked, and the owner sees it only when there is something to pay', async () => {
  for (const bad of ['nope', 'a b@bank', 'x@', 'near@bank?am=1', 'near@bank&pa=thief@bank']) await assert.rejects(upi(NEAR, bad), /bad_upi/, bad);
  assert.equal((await upi(NEAR, ' near.1@okbank ')).worker.upi, 'near.1@okbank');
  const j = await job('accepted');
  assert.ok(!JSON.stringify(await state(SHOP)).includes('okbank'));
  await step(NEAR, j, 'arrive');
  await step(SHOP, j, 'start', (await state(NEAR)).worker.shift.code);
  assert.equal((await state(SHOP)).owner.upi, null);
  await step(SHOP, j, 'finish');
  assert.equal((await state(SHOP)).owner.upi, 'near.1@okbank');
  await step(NEAR, j, 'got_money');
  assert.equal((await state(SHOP)).owner.upi, null, 'gone again once paid');
  assert.equal((await upi(NEAR, '')).worker.upi, null, 'can be removed');
});

test('each side can rate the other, but only after the money has arrived', async () => {
  const early = await job('sent');
  await assert.rejects(rate(SHOP, early, 3), /too_late/);
  await step(NEAR, early, 'got_money');
  await assert.rejects(rate(FAR, early, 1), /too_late/, 'not a stranger');
  await assert.rejects(rate(SHOP, early, 4), /check/);
  assert.equal((await rate(SHOP, early, 1)).owner.score, 1);
  assert.equal((await rate(SHOP, early, 3)).owner.score, 3);
  assert.equal((await rate(NEAR, early, 2)).worker.score, 2);
  await live(NEAR, 0.5);
  const [p] = await as(SHOP, 'select public.nearby_workers($1, $2) r', [LAT, LNG]);
  assert.deepEqual([p.rated, p.good, p.shifts], [1, 1, 1], 'one rating from one job, however often it is tapped');
});

test('past jobs show on both sides, and days worked are counted once', async () => {
  await job('paid');
  await job('paid');
  await job('sent');
  const mine = await as(NEAR, 'select public.my_history() r'), shop = await as(SHOP, 'select public.my_history() r');
  assert.deepEqual([mine.work.length, mine.shop.length, shop.shop.length, shop.work.length], [3, 0, 3, 0]);
  assert.deepEqual([mine.work[0].who, mine.work[0].status, mine.work[2].status, shop.shop[0].who, shop.shop[0].pay], ['Shop', 'sent', 'paid', 'Near', 900]);
  assert.deepEqual((await as(FAR, 'select public.my_history() r')), { shop: [], work: [] });
  assert.equal((await state(NEAR)).worker.days.length, 1);
});

test('an owner who says they paid can hire again, and the older job still waits for its answer', async () => {
  const first = await job('finished');
  await assert.rejects(post(), /already_hiring/);
  await step(SHOP, first, 'sent');
  const second = await job('paid', FAR);
  await step(SHOP, second, 'close');
  assert.deepEqual([(await state(SHOP)).owner.id, (await state(SHOP)).owner.status], [first, 'sent']);
  assert.equal((await step(NEAR, first, 'got_money')).worker.earned, 900);
});

test('a report is kept privately, and only people on the job can make one', async () => {
  const j = await job('accepted');
  await assert.rejects(report(FAR, j, false), /job_gone/);
  await report(NEAR, j, false);
  const { rows } = await db.query<State>('select from_id, about_id, reason, job_status from public.reports');
  assert.deepEqual(rows, [{ from_id: NEAR, about_id: SHOP, reason: 'Felt unsafe', job_status: 'accepted' }]);
  assert.ok(!JSON.stringify(await state(SHOP)).includes('unsafe'), 'the other side is not told');
});

test('after a block, neither side can ever be matched with the other', async () => {
  const j = await job('paid');
  await report(NEAR, j, true);
  await live(NEAR, 0.5);
  assert.deepEqual(await as(SHOP, 'select public.nearby_workers($1, $2) r', [LAT, LNG]), []);
  await assert.rejects(post(NEAR), /not_free/);
  await live(FAR, 2);
  const s = await post(); // the closest is blocked, so the next one is asked
  assert.equal(s.owner.asking.name, 'Far');
  await step(SHOP, s.owner.id, 'cancel');
  const open = (await post(null, 'Kite making')).owner.id;
  assert.deepEqual((await live(NEAR, 0.5)).worker.gigs, []);
  assert.equal((await live(FAR, 2)).worker.gigs[0].id, open);
  await assert.rejects(as(NEAR, 'select public.claim_job($1) r', [open]), /job_gone/);
  await as(FAR, 'select public.claim_job($1) r', [open]);
});

test('nobody can read ratings, reports or blocks directly', async () => {
  for (const sql of ['select * from public.ratings', 'select * from public.reports', 'select * from public.blocks', `select public.is_blocked('${SHOP}', '${NEAR}')`, 'select public.base_state()'])
    await assert.rejects(as(FAR, sql), /permission denied/, sql);
});
