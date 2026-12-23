// Runs the real database file in a small Postgres inside Node. No internet and no Supabase account needed.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { before, test } from 'node:test';

import { PGlite } from '@electric-sql/pglite';

const A = '00000000-0000-0000-0000-00000000000a';
const B = '00000000-0000-0000-0000-00000000000b';
const db = new PGlite();

/** Runs one query as a signed-in user, or as a stranger when id is null. */
async function as<T = Record<string, unknown>>(id: string | null, sql: string, args: unknown[] = []) {
  return db.transaction(async (tx) => {
    await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [id ?? '']);
    await tx.exec(`set local role ${id ? 'authenticated' : 'anon'}`);
    return (await tx.query<T>(sql, args)).rows;
  });
}
type Account = { shop: { name: string; address: string; rate: number } | null; worker: { name: string; dob: string; skills: string[] } | null };
const account = async (id: string) => (await as<{ a: Account }>(id, 'select public.my_account() a'))[0].a;
const saveWorker = (id: string | null, name: string, dob: string | null, skills: string[]) => as(id, 'select public.save_worker($1, $2::date, $3)', [name, dob, skills]);
/** The date, in India, exactly this many years ago, moved by some days. */
const born = async (years: number, days = 0) =>
  (await db.query<{ d: string }>(`select (((now() at time zone 'Asia/Kolkata')::date - make_interval(years => $1))::date + $2::int)::text d`, [years, days])).rows[0].d;

before(async () => {
  // The parts Supabase provides, including its habit of giving API users access to everything new.
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth; grant usage on schema auth, public to anon, authenticated;
    create table auth.users (id uuid primary key, phone text);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant all on functions to anon, authenticated;
    insert into auth.users values ('${A}', '1'), ('${B}', '2');`);
  await db.exec(readFileSync(new URL('./migrations/20261223000000_accounts.sql', import.meta.url), 'utf8'));
});

test('a new account is empty', async () => {
  assert.deepEqual(await account(A), { shop: null, worker: null });
});

test('a shop is saved, and saving again changes it', async () => {
  await as(A, `select public.save_shop(' My Shop ', '1 Main Road', 150)`);
  await as(A, `select public.save_shop('My Shop', '1 Main Road', 200)`);
  assert.deepEqual((await account(A)).shop, { name: 'My Shop', address: '1 Main Road', rate: 200 });
});

test('empty names and silly rates are refused', async () => {
  await assert.rejects(as(A, `select public.save_shop('  ', 'x', 150)`), /check/);
  await assert.rejects(as(A, `select public.save_shop('x', 'x', 0)`), /check/);
  await assert.rejects(as(A, `select public.save_shop('x', 'x', null)`), /null/);
});

test('18 today is allowed, 18 tomorrow is not', async () => {
  await assert.rejects(saveWorker(B, 'Kid', await born(18, 1), ['Cooking']), /under_18/);
  await assert.rejects(saveWorker(B, 'Kid', null, ['Cooking']), /bad_date_of_birth/);
  assert.equal((await account(B)).worker, null);
  await saveWorker(B, 'Adult', await born(18), ['Cooking']);
  assert.equal((await account(B)).worker?.name, 'Adult');
  // An adult cannot be edited into a child either.
  await assert.rejects(saveWorker(B, 'Adult', await born(10), ['Cooking']), /under_18/);
});

test('the same skill typed differently is kept once, in the order picked', async () => {
  await saveWorker(B, 'Adult', '1990-01-31', ['Kite making', 'Tailor', 'photo', 'TAILORING ', 'dj']);
  assert.deepEqual((await account(B)).worker, { name: 'Adult', dob: '1990-01-31', skills: ['Kite making', 'Tailoring', 'Photos', 'DJ'] });
  await assert.rejects(saveWorker(B, 'Adult', '1990-01-31', []), /bad_skills/);
  await assert.rejects(saveWorker(B, 'Adult', '1990-01-31', ['  ']), /check/);
  assert.equal((await account(B)).worker?.skills.length, 4, 'a refused save changes nothing');
});

test('Hindi skills that differ only in vowel signs stay separate', async () => {
  await saveWorker(B, 'Adult', '1990-01-31', ['माली', 'मेला', 'Kite making']);
  assert.deepEqual((await account(B)).worker?.skills, ['माली', 'मेला', 'Kite making']);
});

test('people see only their own rows', async () => {
  assert.equal((await as(B, 'select * from public.businesses')).length, 0);
  assert.equal((await as(A, 'select * from public.workers')).length, 0);
  assert.equal((await as(A, 'select * from public.worker_skills')).length, 0);
  assert.equal((await as(A, 'select * from public.skills where is_custom')).length, 0);
  assert.equal((await as(B, 'select * from public.workers')).length, 1);
});

test('nobody can skip the checks by writing to a table directly', async () => {
  for (const sql of [
    `update public.workers set date_of_birth = '2020-01-01'`,
    `insert into public.workers values ('${A}', 'Kid', '2020-01-01')`,
    `update public.businesses set hourly_rate = 100`,
    `delete from public.businesses`,
    `insert into public.skills (name) values ('spam')`,
    `insert into public.worker_skills values ('${A}', 1, 1)`,
  ]) await assert.rejects(as(A, sql), /permission denied/, sql);
});

test('someone who is not signed in gets nothing', async () => {
  for (const sql of ['select * from public.businesses', 'select * from public.workers', 'select * from public.skills', 'select public.my_account()', `select public.save_shop('x','x',150)`])
    await assert.rejects(as(null, sql), /permission denied/, sql);
  await assert.rejects(saveWorker(null, 'x', '1990-01-01', ['x']), /permission denied/);
});

test('every table has row level security on', async () => {
  const off = await db.query(`select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity`);
  assert.deepEqual(off.rows, []);
});

test('deleting a login removes the person’s data', async () => {
  await db.query('delete from auth.users where id = $1', [B]);
  assert.equal((await db.query('select * from public.workers')).rows.length, 0);
  assert.equal((await db.query('select * from public.worker_skills')).rows.length, 0);
});
