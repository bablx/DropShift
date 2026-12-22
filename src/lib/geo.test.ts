import assert from 'node:assert/strict';
import { test } from 'node:test';

import { between, directionsUrl, distanceLabel, drawScale, metresBetween, metresFrom, offset, regionAt, regionFor, sameView, zoomed } from './geo.ts';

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

test('zoom keeps the middle and the shape, and stops at sensible limits', () => {
  const r = { ...delhi, latitudeDelta: 0.02, longitudeDelta: 0.01 };
  assert.deepEqual(zoomed(r, 0.5), { ...delhi, latitudeDelta: 0.01, longitudeDelta: 0.005 });
  assert.equal(zoomed({ ...r, latitudeDelta: 0.0008 }, 0.5).latitudeDelta, 0.0008);
  assert.equal(zoomed({ ...r, latitudeDelta: 0.9 }, 2).latitudeDelta, 1);
});

test('a tap is not a move, but a drag or a pinch is', () => {
  const r = { ...delhi, latitudeDelta: 0.02, longitudeDelta: 0.01 };
  assert.ok(sameView(r, { ...r, latitude: r.latitude + 0.0001 }));
  assert.ok(!sameView(r, { ...r, latitude: r.latitude + 0.002 }));
  assert.ok(!sameView(r, zoomed(r, 0.8)));
});

test('things on the map shrink when zoomed out and grow when zoomed in, within limits', () => {
  const r = { ...delhi, latitudeDelta: 0.02, longitudeDelta: 0.01 };
  assert.equal(drawScale(r, r), 1);
  assert.equal(drawScale(r, zoomed(r, 2)), 0.5);
  assert.equal(drawScale(r, zoomed(r, 8)), 0.4);
  assert.equal(drawScale(r, zoomed(r, 0.25)), 1.3);
});
