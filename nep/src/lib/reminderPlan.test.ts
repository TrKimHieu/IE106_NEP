/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';

import type { Task } from '../store/types';
import { habitRun, reminderPlan, remindOn, settledToday, shouldMarkDone } from './reminderPlan';
import { mk } from './taskSchedule.test';
import { addDays } from './time';

const TODAY = '2026-11-26';
const NOW = new Date(2026, 10, 26, 6, 0);
const run = (from: string, to: string): string[] => {
  const out: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
  return out;
};

test('habitRun counts scheduled days done before today', () => {
  assert.equal(habitRun(mk({ date: '2026-10-01', doneDates: run('2026-11-20', '2026-11-25') }), TODAY), 6);
});

test('habitRun skips one missed day but stops at two', () => {
  const one = mk({ date: '2026-10-01', doneDates: [...run('2026-11-20', '2026-11-23'), '2026-11-25'] }); // 24 missed
  assert.equal(habitRun(one, TODAY), 5);
  const two = mk({ date: '2026-10-01', doneDates: [...run('2026-11-20', '2026-11-22'), '2026-11-25'] }); // 23, 24 missed
  assert.equal(habitRun(two, TODAY), 1);
});

test('remindOn thins out then stops', () => {
  assert.deepEqual([0, 6, 7, 8, 20, 21, 30].map(remindOn), [true, true, false, true, true, false, false]);
});

test('plan skips untimed, anchors, muted and done tasks', () => {
  const tasks = [
    mk({ id: 'a', start: null }),
    mk({ id: 'b', kind: 'wake' }),
    mk({ id: 'c', remindBefore: null }),
    mk({ id: 'd', doneDates: [TODAY] }),
  ];
  assert.equal(reminderPlan(tasks, TODAY, NOW).filter((r) => r.date === TODAY).length, 0);
});

test('lead defaults to 5 and honours 0 and 15', () => {
  const at = (p: Partial<Task>) => reminderPlan([mk({ repeat: 'none', date: TODAY, ...p })], TODAY, NOW)[0].at;
  assert.deepEqual(at({}), new Date(2026, 10, 26, 7, 55));
  assert.deepEqual(at({ remindBefore: 0 }), new Date(2026, 10, 26, 8, 0));
  assert.deepEqual(at({ remindBefore: 15 }), new Date(2026, 10, 26, 7, 45));
});

test('a 15-minute lead just after midnight lands the evening before', () => {
  const r = reminderPlan([mk({ repeat: 'none', date: '2026-11-27', start: 5, remindBefore: 15 })], TODAY, NOW);
  assert.deepEqual(r[0].at, new Date(2026, 10, 26, 23, 50));
});

test('settled habit is not reminded', () => {
  const t = mk({ date: '2026-10-01', doneDates: run('2026-11-04', '2026-11-25') }); // 22 days
  assert.equal(reminderPlan([t], TODAY, NOW).length, 0);
});

test('habit in days 8 to 21 is reminded every other day', () => {
  const t = mk({ date: '2026-10-01', doneDates: run('2026-11-16', '2026-11-25') }); // run 10
  // horizon 11-26..12-02 projects 10..16; even values are reminded
  assert.deepEqual(reminderPlan([t], TODAY, NOW).map((r) => r.date), ['2026-11-26', '2026-11-28', '2026-11-30', '2026-12-02']);
});

test('settledToday fires on the 21st day only', () => {
  const t = mk({ date: '2026-10-01', doneDates: run('2026-11-06', TODAY) }); // 21 days ending today
  assert.equal(settledToday(t, TODAY), true);
  assert.equal(settledToday(mk({ date: '2026-10-01', doneDates: run('2026-11-05', TODAY) }), TODAY), false);
});

test('shouldMarkDone is idempotent', () => {
  assert.equal(shouldMarkDone([mk({ id: 'x' })], 'x', TODAY), true);
  assert.equal(shouldMarkDone([mk({ id: 'x', doneDates: [TODAY] })], 'x', TODAY), false);
  assert.equal(shouldMarkDone([], 'x', TODAY), false);
});
