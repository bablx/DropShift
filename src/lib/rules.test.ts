import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PEOPLE, SKILLS } from '../data/sample.ts';
import { problemText } from './problems.ts';
import * as r from './rules.ts';

const base = { skill: r.ALL_SKILLS, km: 3, age: 'Any age', gender: 'Anyone' } as const;

test('money is written the Indian way', () => {
  assert.deepEqual([80, 900, 3150, 125000, 12345678].map(r.rupees), ['₹80', '₹900', '₹3,150', '₹1,25,000', '₹1,23,45,678']);
});
test('people come closest first', () => {
  const km = r.findPeople(PEOPLE, base).map((p) => p.km);
  assert.deepEqual(km, [...km].sort((a, b) => a - b));
});
test('nobody under 18 is shown', () => {
  assert.equal(r.findPeople([{ ...PEOPLE[0], age: 17 }], base).length, 0);
});
test('filters work together', () => {
  const got = r.findPeople(PEOPLE, { skill: 'Cooking', km: 2, age: '18 to 25', gender: 'Woman' });
  assert.deepEqual(got.map((p) => p.name), ['Tara']);
});
test('age groups cover everyone exactly once', () => {
  const n = (['18 to 25', '26 to 40', 'Over 40'] as const).map((age) => r.findPeople(PEOPLE, { ...base, age }).length);
  assert.equal(n[0] + n[1] + n[2], PEOPLE.length);
});
test('close trips are in minutes, long ones in km', () => {
  assert.deepEqual([0.8, 3, 7.24].map(r.tripLabel), ['10 min walk', '36 min walk', '7.2 km away']);
});
test('a service fee is added on top and never taken from the worker', () => {
  assert.equal(r.serviceFee(900, 0), 0);
  assert.equal(r.serviceFee(900, 5), 45);
  assert.equal(r.serviceFee(900, 2.5), 23);
});
test('nearest moves to the next closest and then runs out', () => {
  const asked: (typeof PEOPLE)[number]['id'][] = [];
  const names: string[] = [];
  for (let p = r.nextNearest(PEOPLE, 'shop HELPER', asked); p; p = r.nextNearest(PEOPLE, 'shop HELPER', asked)) {
    asked.push(p.id);
    names.push(p.name);
  }
  assert.deepEqual(names, ['Farhan', 'Tara', 'Joseph']);
});
test('every listed skill has someone in the sample data', () => {
  for (const s of SKILLS) assert.ok(r.nextNearest(PEOPLE, s, []), s);
});
test('a new skill can be added, a known one cannot be added twice', () => {
  assert.equal(r.searchSkills(SKILLS, 'Balloon art', 'DJ').add, 'Balloon art');
  assert.equal(r.searchSkills(SKILLS, ' tailoring ', 'DJ').add, null);
  assert.equal(r.searchSkills(SKILLS, '', 'Balloon art').names[0], 'Balloon art');
});
test('phone and age checks', () => {
  assert.deepEqual(['9876543210', '1234567890', '98765'].map(r.validPhone), [true, false, false]);
  assert.deepEqual(['17', '18', '', '5', '62'].map(r.validAge), [false, true, false, false, true]);
});
test('higher pay makes a bigger bubble', () => {
  assert.ok(r.bubbleSize(1200) > r.bubbleSize(900) && r.bubbleSize(900) > r.bubbleSize(300));
});
test('the work clock never passes the booked hours', () => {
  assert.equal(r.workedMinutes(0, 26_000, 6), 130);
  assert.equal(r.clockLabel(130), '2 hr 10 min');
  assert.equal(r.workedMinutes(0, 9_999_999, 6), 360);
});

test('a date of birth is typed, checked and turned into an age', () => {
  assert.equal(r.typeDob('05032001'), '05/03/2001');
  assert.equal(r.typeDob('05/0'), '05/0');
  assert.equal(r.typeDob('05/'), '05', 'the slash can be deleted');
  assert.equal(r.dobToIso('05/03/2001'), '2001-03-05');
  assert.equal(r.isoToDob('2001-03-05'), '05/03/2001');
  for (const wrong of ['31/02/2001', '05/13/2001', '5/3/2001', '']) assert.equal(r.dobToIso(wrong), null, wrong);
  assert.equal(r.ageOn('2008-12-23', '2026-12-23'), 18);
  assert.equal(r.ageOn('2008-12-24', '2026-12-23'), 17);
  assert.equal(r.ageOn('2008-02-29', '2026-02-28'), 17);
  assert.equal(r.indiaToday(Date.parse('2026-12-22T19:00:00Z')), '2026-12-23');
});

test('server errors become plain words', () => {
  assert.match(problemText({ code: 'otp_expired' }), /code doesn’t match/);
  assert.match(problemText({ code: 'P0001', message: 'under_18' }), /18 or over/);
  assert.match(problemText(new TypeError('Failed to fetch')), /internet/);
  assert.equal(problemText({ message: 'secret database detail' }), 'Something went wrong. Please try again.');
});
