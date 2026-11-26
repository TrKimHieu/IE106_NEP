/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';

import type { Task } from '../store/types';
import { overdueTasks, replan, undoPatches } from './replan';
import { mk } from './taskSchedule.test';

const TODAY = '2026-11-26';
const TOMORROW = '2026-11-27';
const WAKE = 420;
const SLEEP = 1380;
const one = (p: Partial<Task>) => mk({ repeat: 'none', ...p });

test('overdue: past undone one-off tasks and today ones that ended', () => {
  const tasks = [
    one({ id: 'past', date: '2026-11-24', start: 600 }),
    one({ id: 'pastUntimed', date: '2026-11-25', start: null }),
    one({ id: 'ended', date: TODAY, start: 480, duration: 30 }), // 8:00–8:30, now 10:00
    one({ id: 'running', date: TODAY, start: 570, duration: 60 }), // 9:30–10:30
    one({ id: 'later', date: TODAY, start: 720 }),
    one({ id: 'done', date: '2026-11-24', doneDates: ['2026-11-24'] }),
    one({ id: 'inbox', date: null, start: null }),
    mk({ id: 'daily', date: '2026-11-01', start: 480 }),
    one({ id: 'wake', kind: 'wake', date: '2026-11-24' }),
  ];
  assert.deepEqual(overdueTasks(tasks, TODAY, 600).map((t) => t.id), ['past', 'pastUntimed', 'ended']);
});

test('replan puts late tasks into free slots after now, without overlap', () => {
  const tasks = [
    one({ id: 'a', date: '2026-11-25', start: 600, duration: 30 }),
    one({ id: 'b', date: '2026-11-25', start: 660, duration: 30 }),
    one({ id: 'busy', date: TODAY, start: 615, duration: 30 }), // 10:15–10:45
  ];
  // now 10:05, so the first step is 10:15, busy until 10:45
  assert.deepEqual(replan(tasks, TODAY, 605, WAKE, SLEEP), [
    { id: 'a', date: TODAY, start: 645 },
    { id: 'b', date: TODAY, start: 675 },
  ]);
});

test('replan sends what does not fit today to tomorrow', () => {
  const late = one({ id: 'a', date: '2026-11-25', start: 600, duration: 60 });
  // now 22:30, sleep 23:00: a 60-minute task cannot fit today
  assert.deepEqual(replan([late], TODAY, 1350, WAKE, SLEEP), [{ id: 'a', date: TOMORROW, start: WAKE }]);
});

test('replan keeps a task when tomorrow is full too, as untimed tomorrow', () => {
  const late = one({ id: 'a', date: '2026-11-25', start: 600, duration: 60 });
  const wall = one({ id: 'wall', date: TOMORROW, start: WAKE, duration: SLEEP - WAKE });
  assert.deepEqual(replan([late, wall], TODAY, 1350, WAKE, SLEEP), [{ id: 'a', date: TOMORROW, start: null }]);
});

test('replan moves nothing when nothing is late', () => {
  assert.deepEqual(replan([one({ date: TODAY, start: 900 })], TODAY, 600, WAKE, SLEEP), []);
});

test('zero-duration late tasks get separate slots', () => {
  const tasks = [one({ id: 'a', date: '2026-11-25', start: null, duration: 0 }), one({ id: 'b', date: '2026-11-25', start: null, duration: 0 })];
  const [a, b] = replan(tasks, TODAY, 605, WAKE, SLEEP);
  assert.notEqual(a.start, b.start);
});

test('undo restores only tasks untouched since the replan', () => {
  const before = [
    { id: 'a', date: '2026-11-24', start: 600 },
    { id: 'b', date: '2026-11-24', start: 660 },
    { id: 'c', date: '2026-11-24', start: 700 },
  ];
  const moves = [
    { id: 'a', date: TODAY, start: 645 },
    { id: 'b', date: TODAY, start: 675 },
    { id: 'c', date: TODAY, start: 705 },
  ];
  const now = [
    one({ id: 'a', date: TODAY, start: 645 }),                        // untouched: restore
    one({ id: 'b', date: TODAY, start: 675, doneDates: [TODAY] }),     // done after replan: keep
    one({ id: 'c', date: TODAY, start: 900 }),                        // re-timed by hand: keep
  ];
  assert.deepEqual(undoPatches(now, moves, before), [{ id: 'a', patch: { date: '2026-11-24', start: 600 } }]);
});
