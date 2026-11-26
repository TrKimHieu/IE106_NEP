/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { absence, cameBack, streakHistory } from './streak';
import { mk } from './taskSchedule.test';
import { addDays } from './time';

const TODAY = '2026-11-26';
const run = (from: string, to: string): string[] => {
  const out: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
  return out;
};
const daily = (doneDates: string[]) => mk({ repeat: 'daily', date: '2026-10-01', doneDates });

test('no history is zero', () => {
  assert.deepEqual(streakHistory([], TODAY), { current: 0, best: 0, restLeft: 0, status: {} });
});

test('today empty does not break the streak', () => {
  const h = streakHistory([daily(run('2026-11-23', '2026-11-25'))], TODAY);
  assert.equal(h.current, 3);
  assert.equal(h.restLeft, 0);
});

test('seventh done day earns one rest day', () => {
  assert.equal(streakHistory([daily(run('2026-11-20', '2026-11-25'))], TODAY).restLeft, 0);
  assert.equal(streakHistory([daily(run('2026-11-19', '2026-11-25'))], TODAY).restLeft, 1);
});

test('rest days cap at two', () => {
  assert.equal(streakHistory([daily(run('2026-10-27', '2026-11-25'))], TODAY).restLeft, 2);
});

test('one missed day is bridged and counts in the length', () => {
  const done = [...run('2026-11-12', '2026-11-18'), ...run('2026-11-20', '2026-11-26')];
  const h = streakHistory([daily(done)], TODAY);
  assert.equal(h.status['2026-11-19'], 'rest');
  assert.equal(h.current, 15);
  assert.equal(h.restLeft, 1); // earned at done day 7, spent on 11-19, earned again at done day 14
});

test('gap longer than rest days resets and marks nothing', () => {
  const done = [...run('2026-11-01', '2026-11-14'), ...run('2026-11-18', '2026-11-26')];
  const h = streakHistory([daily(done)], TODAY);
  assert.equal(h.status['2026-11-15'], undefined);
  assert.equal(h.current, 9);
  assert.equal(h.best, 14);
});

test('open gap up to yesterday is bridged when rest days cover it', () => {
  const h = streakHistory([daily(run('2026-11-18', '2026-11-24'))], TODAY);
  assert.equal(h.status['2026-11-25'], 'rest');
  assert.equal(h.current, 8);
  assert.equal(h.restLeft, 0);
});

test('open gap longer than rest days means current is zero', () => {
  const h = streakHistory([daily(run('2026-11-10', '2026-11-16'))], TODAY);
  assert.equal(h.current, 0);
  assert.equal(h.restLeft, 0);
  assert.equal(h.best, 7);
});

test('wake and sleep tasks do not count', () => {
  const h = streakHistory([mk({ kind: 'wake', repeat: 'daily', date: '2026-10-01', doneDates: run('2026-11-20', '2026-11-26') })], TODAY);
  assert.equal(h.current, 0);
});

test('completion on an unscheduled day does not count', () => {
  const t = mk({ repeat: 'none', date: '2026-11-25', doneDates: ['2026-11-24'] });
  assert.equal(streakHistory([t], TODAY).current, 0);
});

test('no history is not an absence', () => {
  assert.equal(absence([], TODAY), null);
});

test('two missed days is not an absence', () => {
  assert.equal(absence([daily(['2026-11-23'])], TODAY), null); // 24, 25 missed
});

test('three missed days is an absence', () => {
  assert.deepEqual(absence([daily(['2026-11-22'])], TODAY), { lastDone: '2026-11-22', days: 3 });
});

test('done today ends the absence', () => {
  assert.equal(absence([daily(['2026-11-10', TODAY])], TODAY), null);
});

test('wake-only completions do not end an absence', () => {
  const wake = mk({ kind: 'wake', repeat: 'daily', date: '2026-10-01', doneDates: run('2026-11-20', TODAY) });
  assert.deepEqual(absence([daily(['2026-11-19']), wake], TODAY), { lastDone: '2026-11-19', days: 6 });
});

test('came back after a three-day gap', () => {
  assert.equal(cameBack([daily(['2026-11-20', '2026-11-24'])], TODAY), true); // 21, 22, 23 missed
  assert.equal(cameBack([daily(['2026-11-20', '2026-11-23'])], TODAY), false); // only 2 missed
});
