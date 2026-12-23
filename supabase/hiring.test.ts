// Runs the database files in a small Postgres inside Node, and plays through real hires.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { before, beforeEach, test } from 'node:test';

import { PGlite } from '@electric-sql/pglite';

const id = (n: number) => `00000000-0000-0000-0000-00000000000${n}`;
const [SHOP, NEAR, FAR, SHOP2] = [1, 2, 3, 4].map(id);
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
const live = (who: string, km: number, on = true) => as(who, 'select public.my_state($1, $2, $3) r', [on, LAT + km / 111.2, LNG]);
const post = (who = SHOP, worker: string | null = null, skill = 'Cooking') => as(who, `select public.create_job($1, 'Right now', 6, $2, $3, $4) r`, [skill, LAT, LNG, worker]);
const answer = async (who: string, yes: boolean) => as(who, 'select public.answer_offer($1, $2) r', [(await state(who)).worker.offer.offer, yes]);
const claim = (who: string, job: string) => as(who, 'select public.claim_job($1) r', [job]);
const step = (who: string, job: string, s: string, code: string | null = null) => as(who, 'select public.job_step($1, $2, $3) r', [job, s, code]);
const walk = (who: string, km: number) => as(who, 'select public.on_my_way($1, $2) r', [LAT + km / 111.2, LNG]);
const spots = async () => (await db.query('select walk_lat, walk_lng, walk_at from public.jobs')).rows[0];
const timeOut = () => db.query(`update public.offers set expires_at = now() - interval '1 second' where status = 'pending'`);

before(async () => {
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth; grant usage on schema auth, public to anon, authenticated;
    create table auth.users (id uuid primary key, phone text);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant all on functions to anon, authenticated;`);
  for (const f of ['20261223000000_accounts', '20261224000000_hiring', '20261225000000_live_walk', '20261226000000_pay_and_trust', '20261227000000_everyone_hires', '20261228000000_wider_range'])
    await db.exec(readFileSync(new URL(`./migrations/${f}.sql`, import.meta.url), 'utf8'));
  for (const n of [1, 2, 3, 4]) await db.query('insert into auth.users values ($1, $2)', [id(n), `91900000000${n}`]);
  for (const s of [SHOP, SHOP2]) await as(s, `select public.save_shop('Shop', '1 Road', 150) r`);
  for (const [w, name] of [[NEAR, 'Near'], [FAR, 'Far']]) await as(w, `select public.save_worker($1, '1990-01-01', '{Cooking,Photos}') r`, [name]);
});
beforeEach(async () => {
  await db.exec('delete from public.jobs; update public.workers set is_live = false, seen_at = null, lat = null, lng = null');
  await live(NEAR, 0.5);
  await live(FAR, 2);
});

test('the closest person is asked first, then the next, and pay is worked out by the server', async () => {
  const s = await post();
  assert.equal(s.owner.asking.name, 'Near');
  assert.equal(s.owner.total, 900);
  assert.equal((await state(FAR)).worker.offer, null);
  await answer(NEAR, false);
  assert.equal((await state(SHOP)).owner.asking.name, 'Far');
  await timeOut();
  const after = await state(SHOP);
  assert.deepEqual([after.owner.status, after.owner.asking, after.owner.asked, after.owner.last.status], ['open', null, 2, 'expired']);
});

test('a late yes is refused', async () => {
  await post();
  const offer = (await state(NEAR)).worker.offer.offer;
  await timeOut();
  await assert.rejects(as(NEAR, 'select public.answer_offer($1, true) r', [offer]), /job_gone/);
});

test('someone else’s offer cannot be answered', async () => {
  await post();
  const offer = (await state(NEAR)).worker.offer.offer;
  await assert.rejects(as(FAR, 'select public.answer_offer($1, true) r', [offer]), /job_gone/);
});

test('a job nobody was free for is on the map, and only the first worker gets it', async () => {
  const job = (await post(SHOP, null, 'Kite making')).owner.id;
  assert.equal((await live(NEAR, 0.5)).worker.gigs[0].id, job);
  assert.equal((await live(FAR, 2)).worker.gigs[0].id, job);
  await claim(FAR, job);
  await assert.rejects(claim(NEAR, job), /job_gone/);
  assert.equal((await state(SHOP)).owner.worker.name, 'Far');
  assert.deepEqual((await live(NEAR, 0.5)).worker.gigs, []);
});

test('nobody can take a job from the map while someone else is being asked', async () => {
  const job = (await post()).owner.id;
  assert.deepEqual((await live(FAR, 2)).worker.gigs, []);
  await assert.rejects(claim(FAR, job), /job_gone/);
});

test('a worker cannot hold two jobs, and a busy worker is not shown', async () => {
  await post();
  await answer(NEAR, true);
  const other = (await post(SHOP2, null, 'Kite making')).owner.id;
  await assert.rejects(claim(NEAR, other), /go_live_first/);
  await assert.rejects(db.query(`update public.jobs set worker_id = $1, status = 'accepted' where id = $2`, [NEAR, other]), /one_job_per_worker/);
  const list = await as(SHOP2, 'select public.nearby_workers($1, $2) r', [LAT, LNG]);
  assert.deepEqual(list.map((p: State) => p.name), ['Far']);
});

test('choosing one person asks only them', async () => {
  await post(SHOP, FAR);
  assert.equal((await state(NEAR)).worker.offer, null);
  await assert.rejects(post(SHOP2, FAR), /not_free/);
  await answer(FAR, false);
  const { owner } = await state(SHOP);
  assert.deepEqual([owner.status, owner.last], ['failed', { name: 'Far', status: 'declined' }]);
  await post(SHOP, NEAR); // and can choose again
});

test('a shop has one job at a time', async () => {
  await post();
  await assert.rejects(post(), /already_hiring/);
});

test('people who are off, gone quiet, or too far away are never asked', async () => {
  await live(NEAR, 0.5, false);
  await db.query(`update public.workers set seen_at = now() - interval '2 minutes' where id = $1`, [FAR]);
  assert.equal((await post()).owner.asking, null);
  await live(NEAR, 11);
  assert.equal((await state(SHOP)).owner.asking, null);
  await live(FAR, 1); // coming live now gets the job
  assert.equal((await state(SHOP)).owner.asking.name, 'Far');
});

test('someone up to 10 km away can be found, but anyone closer is asked first', async () => {
  await live(NEAR, 9.5);
  assert.equal((await post()).owner.asking.name, 'Far', '2 km beats 9.5 km');
  await answer(FAR, false);
  assert.equal((await state(SHOP)).owner.asking.name, 'Near');
  await answer(NEAR, false);
  assert.equal((await live(NEAR, 9.5)).worker.gigs.length, 1);
  assert.equal((await live(NEAR, 10.5)).worker.gigs.length, 0);
  assert.equal((await state(SHOP)).max_km, 10);
  await db.exec('update public.settings set max_km = 5');
  assert.equal((await live(NEAR, 9.5)).worker.gigs.length, 0, 'the setting can be changed later');
  await db.exec('update public.settings set max_km = 10');
});

test('going off forgets the location', async () => {
  await live(NEAR, 0.5, false);
  assert.deepEqual((await db.query('select lat, lng, seen_at from public.workers where id = $1', [NEAR])).rows, [{ lat: null, lng: null, seen_at: null }]);
});

test('phone numbers and the start code stay hidden until the right moment', async () => {
  const early = JSON.stringify([await post(), await state(NEAR), await as(SHOP2, 'select public.nearby_workers($1, $2) r', [LAT, LNG])]);
  assert.ok(!early.includes('9190000') && !early.includes('12.974'), early);
  await answer(NEAR, true);
  const job = (await state(SHOP)).owner.id;
  assert.equal((await state(SHOP)).owner.phone, '919000000002');
  assert.equal((await state(NEAR)).worker.shift.phone, '919000000001');
  assert.equal((await state(NEAR)).worker.shift.code, null, 'no code before arriving');
  await step(NEAR, job, 'arrive');
  assert.match((await state(NEAR)).worker.shift.code, /^\d{4}$/);
  assert.ok(!('code' in (await state(SHOP)).owner), 'the owner is never sent the code');
});

test('a whole job, where each side can only do its own steps', async () => {
  await post();
  await answer(NEAR, true);
  const job = (await state(SHOP)).owner.id;
  await assert.rejects(step(SHOP, job, 'arrive'), /too_late/);
  await step(NEAR, job, 'arrive');
  const code = (await state(NEAR)).worker.shift.code;
  await assert.rejects(step(NEAR, job, 'start', code), /too_late/, 'the worker cannot start the clock');
  await assert.rejects(step(SHOP, job, 'start', code === '0000' ? '1111' : '0000'), /wrong_code/);
  await assert.rejects(step(SHOP, job, 'start'), /wrong_code/);
  await step(SHOP, job, 'start', code);
  await assert.rejects(step(NEAR, job, 'cancel'), /too_late/);
  await step(NEAR, job, 'finish');
  await assert.rejects(step(SHOP, job, 'got_money'), /too_late/, 'the owner cannot say it is paid');
  await step(SHOP, job, 'sent');
  assert.equal((await state(SHOP)).owner.status, 'sent');
  const w = (await step(NEAR, job, 'got_money')).worker;
  assert.deepEqual([w.earned, w.done, w.shift.status], [900, { Cooking: 1 }, 'paid']);
  assert.equal((await state(SHOP)).owner.phone, null, 'the number goes away when the job is over');
  await step(NEAR, job, 'close');
  assert.equal((await state(NEAR)).worker.shift, null);
  assert.equal((await state(SHOP)).owner.status, 'paid');
});

test('either side can cancel before the work starts, and the other is told', async () => {
  await post();
  await answer(NEAR, true);
  const job = (await state(SHOP)).owner.id;
  await assert.rejects(step(FAR, job, 'cancel'), /job_gone/, 'strangers cannot');
  await step(NEAR, job, 'cancel');
  const { owner } = await state(SHOP);
  assert.deepEqual([owner.status, owner.cancelled_by], ['cancelled', 'worker']);
  assert.equal((await state(NEAR)).worker.shift, null);
});

test('only the owner who hired them sees a worker walk over, and only until they arrive', async () => {
  await post();
  await walk(NEAR, 0.4); // asked, but has not said yes
  assert.equal((await state(SHOP)).owner.walk, null);
  await answer(NEAR, true);
  assert.equal((await state(SHOP)).owner.walk, null, 'nothing until they share it');
  await walk(FAR, 1); // someone else cannot move them
  assert.equal((await state(SHOP)).owner.walk, null);
  await walk(NEAR, 0.3);
  const { owner } = await state(SHOP);
  assert.ok(Math.abs(owner.walk.lat - (LAT + 0.3 / 111.2)) < 1e-9);
  assert.deepEqual([owner.lat, owner.lng], [LAT, LNG]);
  for (const other of [FAR, SHOP2, NEAR]) assert.ok(!JSON.stringify(await state(other)).includes('walk'), 'nobody else is sent it');
  await step(NEAR, owner.id, 'arrive');
  assert.equal((await state(SHOP)).owner.walk, null);
  assert.deepEqual(await spots(), { walk_lat: null, walk_lng: null, walk_at: null }, 'and it is wiped, not only hidden');
  await walk(NEAR, 0.2);
  assert.deepEqual(await spots(), { walk_lat: null, walk_lng: null, walk_at: null }, 'a late message changes nothing');
});

test('cancelling wipes the spot, and an old spot is not shown', async () => {
  const job = (await post()).owner.id;
  await answer(NEAR, true);
  await walk(NEAR, 0.3);
  await db.query(`update public.jobs set walk_at = now() - interval '20 minutes'`);
  assert.equal((await state(SHOP)).owner.walk, null);
  await step(SHOP, job, 'cancel');
  assert.deepEqual(await spots(), { walk_lat: null, walk_lng: null, walk_at: null });
});

test('nobody can reach the tables or the inner functions directly', async () => {
  for (const sql of ['select * from public.jobs', 'select * from public.offers', `select public.take_job('${id(1)}', '${NEAR}')`, `select public.person('${NEAR}')`, 'select public.free_workers(1, 1)', 'select public.base_state()', `select public.advance_job('${id(1)}')`])
    await assert.rejects(as(FAR, sql), /permission denied/, sql);
});
