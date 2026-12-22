/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { compare, improvement, minutesByTag, periodMetrics, periodRange, periodSummary, previousRange, timeShare } from './stats';
import { mk } from './taskSchedule.test';
import { addDays } from './time';

test('periodRange week starts Monday', () => {
  assert.deepEqual(periodRange('week', '2026-11-26'), { start: '2026-11-23', end: '2026-11-29' });
});

test('periodRange month', () => {
  assert.deepEqual(periodRange('month', '2026-11-26'), { start: '2026-11-01', end: '2026-11-30' });
});

test('previousRange', () => {
  assert.deepEqual(previousRange('week', '2026-11-26'), { start: '2026-11-16', end: '2026-11-22' });
  assert.deepEqual(previousRange('month', '2026-03-31'), { start: '2026-02-01', end: '2026-02-28' });
});

test('minutesByTag sums done durations', () => {
  const t = mk({ tag: 'Học', duration: 30, doneDates: ['2026-11-23', '2026-11-24', '2026-11-25'] });
  assert.deepEqual(minutesByTag([t], periodRange('week', '2026-11-26')), { Học: 90 });
});

test('compare prev zero', () => {
  assert.equal(compare(60, 0).pct, null);
});

test('compare growth', () => {
  assert.equal(compare(140, 100).pct, 40);
  assert.equal(compare(85, 100).pct, -15);
});

test('insight mentions the biggest change', () => {
  const cur = ['2026-11-23', '2026-11-24'];
  const prev = ['2026-11-16'];
  const t = mk({ tag: 'Học', duration: 70, doneDates: [...prev, ...cur].slice(0, 3) });
  // prev week: 70, this week: 140 → +100%
  const s = periodSummary([t], 'week', '2026-11-26');
  assert.match(s.insight, /Học/);
  assert.match(s.insight, /100%/);
  assert.match(s.insight, /^Tuần này, .* so với tuần trước\.$/);
});

test('insight with no data', () => {
  assert.equal(periodSummary([], 'week', '2026-11-26').insight, 'Hoàn thành vài việc để xem so sánh.');
});

test('period longest streak runs through a rest day', () => {
  // week of 2026-11-23 (Mon) .. 2026-11-29; done 11-16..11-22 earns a rest day, 11-24 missed
  const done = ['2026-11-16', '2026-11-17', '2026-11-18', '2026-11-19', '2026-11-20', '2026-11-21', '2026-11-22', '2026-11-23', '2026-11-25', '2026-11-26'];
  const t = mk({ repeat: 'daily', date: '2026-10-01', doneDates: done, tag: 'Học' });
  assert.equal(periodSummary([t], 'week', '2026-11-26', '2026-11-26').longestStreak, 4); // 23, 24 rest, 25, 26
});

const span = (from: string, to: string) => { const out: string[] = []; for (let d = from; d <= to; d = addDays(d, 1)) out.push(d); return out; };

test('period streak never spends rest days on future days', () => {
  const t = mk({ repeat: 'daily', date: '2026-10-01', doneDates: span('2026-11-12', '2026-11-26') });
  assert.equal(periodSummary([t], 'week', '2026-11-26', '2026-11-26').longestStreak, 4); // 23..26 only
});

test('past period uses full history, so a gap later broken is not rest', () => {
  // 11 days earn 1 rest day; nothing after 11-20 so the streak breaks before today
  const t = mk({ repeat: 'daily', date: '2026-10-01', doneDates: span('2026-11-10', '2026-11-20') });
  assert.equal(periodSummary([t], 'week', '2026-11-18', '2026-11-26').longestStreak, 5); // 16..20, 21 not rest
});

test('periodMetrics counts only days up to today', () => {
  const t = mk({ id: 'a', tag: 'Học', date: '2026-11-23', doneDates: ['2026-11-23', '2026-11-25'] });
  const m = periodMetrics([t], 'week', periodRange('week', '2026-11-25'), '2026-11-25');
  assert.equal(m.days, 3);
  assert.equal(m.activeDays, 2);
  assert.equal(m.rate, 67);
  assert.equal(m.minutes, 60);
  assert.deepEqual(m.slots, [1, 0, 1, 0, 0, 0, 0]);
});

test('improvement verdict and timeShare list empty tags', () => {
  const up = improvement({ rate: 80, activeDays: 6, days: 7, minutes: 300, slots: [] }, { rate: 40, activeDays: 2, days: 7, minutes: 100, slots: [] }, 'month');
  assert.equal(up.verdict, 'Cải thiện rõ so với tháng trước.');
  const t = mk({ id: 'a', tag: 'Học', date: '2026-11-23', doneDates: ['2026-11-23'] });
  const s = timeShare([t], periodRange('week', '2026-11-25'), ['Học', 'Tập luyện']);
  assert.deepEqual(s.rows.map((r) => [r.tag, r.pct]), [['Học', 100], ['Tập luyện', 0]]);
  assert.match(s.remark, /Học chiếm 100%/);
});
