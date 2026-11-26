/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { weekRings } from './rings';
import { mk } from './taskSchedule.test';

const TODAY = '2026-11-26'; // Thursday; week starts Mon 23

test('weekRings returns 6 rings, current week first', () => {
  const r = weekRings([], TODAY);
  assert.equal(r.rings.length, 6);
  assert.equal(r.rings[0].start, '2026-11-23');
  assert.equal(r.rings[1].start, '2026-11-16');
});

test('weekRings empty history is thin, never NaN', () => {
  const r = weekRings([], TODAY);
  for (const ring of r.rings) {
    assert.equal(ring.width, 2);
    assert.ok(Number.isFinite(ring.opacity));
  }
  assert.equal(r.daysDone, 0);
  assert.equal(r.wilted, true);
});

test('busier week is thicker', () => {
  const t = mk({ date: '2026-11-01', duration: 60, doneDates: ['2026-11-16', '2026-11-17', '2026-11-18', '2026-11-24'] });
  const r = weekRings([t], TODAY);
  assert.equal(r.rings[1].minutes, 180);
  assert.equal(r.rings[1].width, 10);
  assert.ok(r.rings[0].width < r.rings[1].width);
  assert.ok(r.rings[0].width > 2);
});

test('daysDone and wilted', () => {
  const t = mk({ date: '2026-11-01', doneDates: ['2026-11-23', '2026-11-25'] });
  const r = weekRings([t], TODAY);
  assert.equal(r.daysDone, 2);
  assert.equal(r.wilted, false); // yesterday (25) done
  assert.equal(weekRings([t], '2026-11-28').wilted, true);
});

test('outer rings fade', () => {
  const r = weekRings([], TODAY);
  assert.ok(r.rings[5].opacity < r.rings[1].opacity);
});
