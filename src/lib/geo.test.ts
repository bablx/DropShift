import assert from 'node:assert/strict';
import { test } from 'node:test';

import { between, directionsUrl, distanceLabel, metresBetween, metresFrom, offset, regionAt, regionFor } from './geo.ts';

const delhi = { latitude: 28.6139, longitude: 77.209 };
const near = (a: number, b: number, by: number) => assert.ok(Math.abs(a - b) <= by, `${a} is not close to ${b}`);

test('distance matches a known one: India Gate to Rashtrapati Bhavan is about 2.9 km', () => {
  near(metresBetween({ latitude: 28.6129, longitude: 77.2295 }, { latitude: 28.6143, longitude: 77.1994 }), 2945, 40);
});

test('moving a place and measuring it gives the same distance back', () => {
  const p = offset(delhi, 300, -400);
  near(metresBetween(delhi, p), 500, 1);
  near(metresFrom(delhi, p).east, 300, 1);
  near(metresFrom(delhi, p).north, -400, 1);
});

test('distances read naturally', () => {
  assert.equal(distanceLabel(452), '450 m');
  assert.equal(distanceLabel(996), '1.0 km');
  assert.equal(distanceLabel(1240), '1.2 km');
});

test('a walk goes from start to end', () => {
  const end = offset(delhi, 1000, 0);
  assert.deepEqual(between(delhi, end, 0), delhi);
  near(metresBetween(delhi, between(delhi, end, 0.25)), 250, 1);
});

test('the small map always has room for both places', () => {
  const b = offset(delhi, 500, 700);
  const r = regionFor(delhi, b);
  for (const p of [delhi, b]) {
    assert.ok(Math.abs(p.latitude - r.latitude) < r.latitudeDelta / 2);
    assert.ok(Math.abs(p.longitude - r.longitude) < r.longitudeDelta / 2);
  }
  assert.ok(regionFor(delhi, delhi).latitudeDelta > 0);
});

test('the big map puts you at the chosen pixel', () => {
  const r = regionAt(delhi, 100, 250, 390, 600, 4);
  const topLeft = { latitude: r.latitude + r.latitudeDelta / 2, longitude: r.longitude - r.longitudeDelta / 2 };
  const m = metresFrom(topLeft, delhi);
  near(m.east / 4, 100, 1);
  near(-m.north / 4, 250, 1);
});

test('directions open the right maps app', () => {
  assert.match(directionsUrl(delhi, 'ios'), /^https:\/\/maps\.apple\.com\/\?daddr=28\.613900,77\.209000/);
  assert.match(directionsUrl(delhi, 'android'), /google\.com.*destination=28\.613900,77\.209000/);
});
