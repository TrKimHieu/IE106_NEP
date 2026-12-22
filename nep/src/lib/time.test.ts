import assert from 'node:assert/strict';
import { test } from 'node:test';

import { dayPhrase, fmtDur } from './time';

test('dayPhrase names the days around today and dates the rest', () => {
  const today = '2026-12-31';
  assert.deepEqual(['2026-12-31', '2027-01-01', '2027-01-02', '2026-12-30', '2026-12-02', '2027-02-12'].map((k) => dayPhrase(k, today)),
    ['hôm nay', 'ngày mai', 'ngày mốt', 'hôm qua', 'ngày 2/12', 'ngày 12/2/2027']);
});

test('durations are written in full words', () => {
  assert.equal(fmtDur(0), '0 phút');
  assert.equal(fmtDur(45), '45 phút');
  assert.equal(fmtDur(60), '1 giờ');
  assert.equal(fmtDur(90), '1 giờ 30 phút');
});
