/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { mk } from './taskSchedule.test';
import { wrappedData } from './wrapped';
import { addDays } from './time';

const TODAY = '2026-11-26';

test('no history has no data', () => {
  const w = wrappedData([], TODAY);
  assert.equal(w.hasData, false);
  assert.equal(w.topTag, null);
  assert.equal(w.monthLabel, 'Tháng 11');
});

test('totals and top tag', () => {
  const hoc = mk({ tag: 'Học', date: '2026-11-01', duration: 60, doneDates: ['2026-11-02', '2026-11-03'] });
  const run = mk({ tag: 'Tập luyện', date: '2026-11-01', duration: 30, doneDates: ['2026-11-02'] });
  const w = wrappedData([hoc, run], TODAY);
  assert.equal(w.hasData, true);
  assert.equal(w.totalMinutes, 150);
  assert.equal(w.topTag?.tag, 'Học');
  assert.equal(w.topTag?.minutes, 120);
  assert.equal(w.topTag?.pct, null); // October empty
  assert.equal(w.longestStreak, 2);
});

test('top tag compares with last month', () => {
  const hoc = mk({ tag: 'Học', date: '2026-10-01', duration: 60, doneDates: ['2026-10-05', '2026-11-02', '2026-11-03'] });
  assert.equal(wrappedData([hoc], TODAY).topTag?.pct, 100);
});

test('Wrapped mentions only the highest streak milestone newly reached in the month', () => {
  const doneDates = Array.from({ length: 7 }, (_, i) => addDays(TODAY, -i));
  const w = wrappedData([mk({ date: '2026-11-01', doneDates })], TODAY);
  assert.ok(w.badgesThisMonth.includes('Một tuần trọn'));
  assert.ok(!w.badgesThisMonth.includes('3 ngày liền'));
});
