import assert from 'node:assert/strict';
import { test } from 'node:test';

import { lastFive, PAY_APPS, streak, upiLink, validUpi } from './pay.ts';

test('a UPI ID that could change the payment link is refused', () => {
  for (const ok of ['near@okbank', ' 9000000002@ybl ', 'a.b-c_d@bank1']) assert.ok(validUpi(ok), ok);
  for (const bad of ['', 'near', 'near@', '@bank', 'near@bank&am=1', 'near@ok bank', 'near@bank?x']) assert.ok(!validUpi(bad), bad);
});
test('the UPI link has the right person and amount', () => {
  const u = new URL(upiLink('near@okbank', 'Asha & Co', 900));
  assert.deepEqual([u.searchParams.get('pa'), u.searchParams.get('pn'), u.searchParams.get('am'), u.searchParams.get('cu')], ['near@okbank', 'Asha & Co', '900.00', 'INR']);
});
test('every payment app gets the same person and amount', () => {
  const ask = (s: string) => s.slice(s.indexOf('?'));
  const links = PAY_APPS.map((a) => upiLink('near@okbank', 'Asha', 900, a.start));
  assert.ok(links.every((l) => ask(l) === ask(links[0])));
  assert.ok(links[1].startsWith('phonepe://pay?pa=near@okbank&'));
});
test('days in a row', () => {
  const t = '2027-01-02';
  assert.equal(streak([], t), 0);
  assert.equal(streak(['2027-01-02', '2027-01-01', '2026-12-31', '2026-12-29'], t), 3);
  assert.equal(streak(['2027-01-01', '2026-12-31'], t), 2, 'today is not over yet');
  assert.equal(streak(['2026-12-31'], t), 0);
  assert.deepEqual(lastFive(['2027-01-01'], t).map((d) => [d.name, d.worked]), [['Tue', false], ['Wed', false], ['Thu', false], ['Fri', true], ['Sat', false]]);
});
