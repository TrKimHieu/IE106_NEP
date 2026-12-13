import assert from 'node:assert/strict';
import { test } from 'node:test';

import { dayPhrase } from './time';

test('dayPhrase names the days around today and dates the rest', () => {
  const today = '2026-12-31';
  assert.deepEqual(['2026-12-31', '2027-01-01', '2027-01-02', '2026-12-30', '2026-12-02', '2027-02-12'].map((k) => dayPhrase(k, today)),
    ['hôm nay', 'ngày mai', 'ngày mốt', 'hôm qua', 'ngày 2/12', 'ngày 12/2/2027']);
});
