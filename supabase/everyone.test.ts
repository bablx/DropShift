// Homes that hire, the parts of a price, and deleting an account, on the real database files.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { beforeEach, test } from 'node:test';

import { PGlite } from '@electric-sql/pglite';

const id = (n: number) => `00000000-0000-0000-0000-00000000000${n}`;
const [HOME, WORKER] = [1, 2].map(id);
const LAT = 12.9707, LNG = 77.5909;
type State = any;
let db: PGlite;

async function as(who: string, sql: string, args: unknown[] = []): Promise<State> {
  return db.transaction(async (tx) => {
    await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [who]);
    await tx.exec('set local role authenticated');
    return (await tx.query<{ r: State }>(sql, args)).rows[0]?.r;
  });
}
const state = (who: string) => as(who, 'select public.my_state() r');
const live = () => as(WORKER, 'select public.my_state(true, $1, $2) r', [LAT, LNG]);
const post = (total: number | null = null, skill = 'Cooking') => as(HOME, `select public.create_job($1, 'Right now', 6, $2, $3, null, $4) r`, [skill, LAT, LNG, total]);
const step = (who: string, job: string, s: string, code: string | null = null) => as(who, 'select public.job_step($1, $2, $3) r', [job, s, code]);
const accept = async () => { await as(WORKER, 'select public.answer_offer($1, true) r', [(await state(WORKER)).worker.offer.offer]); return (await state(HOME)).owner.id; };
const fee = (n: number) => db.query('update public.settings set service_fee_percent = $1', [n]);
async function pay(job: string) {
  await step(WORKER, job, 'arrive');
  await step(HOME, job, 'start', (await state(WORKER)).worker.shift.code);
  for (const [who, s] of [[WORKER, 'finish'], [HOME, 'sent'], [WORKER, 'got_money']]) await step(who, job, s);
}

beforeEach(async () => {
  db = new PGlite();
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
  for (const n of [1, 2]) await db.query('insert into auth.users values ($1, $2)', [id(n), `91900000000${n}`]);
  await as(HOME, `select public.save_shop('Asha', 'Flat 4, Rose Lane', 150, 'home') r`);
  await as(WORKER, `select public.save_worker('Near', '1990-01-01', '{Cooking}') r`);
  await live();
});

test('a home can hire, and its address and exact spot stay hidden until someone accepts', async () => {
  assert.equal((await as(HOME, 'select public.my_account() r')).shop.home, true);
  await post();
  const { offer } = (await state(WORKER)).worker;
  assert.deepEqual([offer.home, offer.shop], [true, 'Asha']);
  assert.ok(!JSON.stringify(offer).includes('Rose Lane') && offer.lat !== LAT && offer.lng !== LNG);
  await accept();
  const { shift } = (await state(WORKER)).worker;
  assert.deepEqual([shift.address, shift.lat, shift.lng], ['Flat 4, Rose Lane', LAT, LNG]);
});

test('a home job on the map hides the address too, and a business shows it', async () => {
  await post(null, 'Kite making');
  assert.ok(!JSON.stringify((await live()).worker.gigs).includes('Rose Lane'));
  await as(HOME, `select public.save_shop('Asha Stores', '1 Road', 150) r`);
  assert.equal((await live()).worker.gigs[0].address, '1 Road');
  await assert.rejects(as(HOME, `select public.save_shop('x', 'x', 150, 'castle') r`), /check/);
});

test('it is free now: pay, fee and total are stored apart, and the fee is 0', async () => {
  const s = await post(900);
  assert.deepEqual([s.fee_percent, s.owner.pay, s.owner.fee, s.owner.total], [0, 900, 0, 900]);
});

test('with a fee switched on, the owner pays it on top and the worker keeps everything', async () => {
  await fee(5);
  await assert.rejects(post(900), /price_changed/, 'never a price the owner was not shown');
  const s = await post(945);
  assert.deepEqual([s.fee_percent, s.owner.pay, s.owner.fee, s.owner.total], [5, 900, 45, 945]);
  assert.equal((await state(WORKER)).worker.offer.pay, 900);
  const job = await accept();
  await fee(10);
  assert.equal((await state(HOME)).owner.total, 945, 'a later change never touches this job');
  await pay(job);
  assert.equal((await state(WORKER)).worker.earned, 900);
  assert.deepEqual([(await as(WORKER, 'select public.my_history() r')).work[0].pay, (await as(HOME, 'select public.my_history() r')).shop[0].pay], [900, 945]);
});

test('nobody can change the fee from the app', async () => {
  for (const sql of ['update public.settings set service_fee_percent = 0', 'select * from public.settings', 'select public.fee_percent()']) await assert.rejects(as(HOME, sql), /permission denied/);
});

test('deleting an account removes the person, but not the other side’s earnings', async () => {
  await post();
  const job = await accept();
  await assert.rejects(as(HOME, 'select public.delete_account() r'), /finish_first/);
  await assert.rejects(as(WORKER, 'select public.delete_account() r'), /finish_first/);
  await pay(job);
  await as(HOME, 'select public.delete_account() r');
  const { rows } = await db.query<State>('select (select count(*)::int from auth.users) u, (select count(*)::int from public.businesses) b, lat, business_id from public.jobs');
  assert.deepEqual(rows, [{ u: 1, b: 0, lat: 13, business_id: null }]);
  const w = (await state(WORKER)).worker;
  assert.deepEqual([w.earned, w.shift.shop], [900, 'Closed account']);
  await assert.rejects(as(WORKER, 'select public.rate_job($1, 3) r', [job]), /too_late/);
  await as(WORKER, 'select public.delete_account() r');
  assert.equal((await db.query<State>('select count(*)::int n from public.workers')).rows[0].n, 0);
});

test('someone looking for help can delete their account, and the search ends', async () => {
  await post();
  await as(HOME, 'select public.delete_account() r');
  assert.equal((await state(WORKER)).worker.offer, null);
});
