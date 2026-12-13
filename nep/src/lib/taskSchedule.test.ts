/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';

import type { Task } from '../store/types';
import { completionProgress, countedOn, occursOn, tasksOn } from './taskSchedule';

test('one finished task fills its own day even when another day has more tasks', () => {
  const monday = '2026-11-16';
  const tuesday = '2026-11-17';
  const entries = [
    mk({ id: 'anchor', kind: 'wake', start: 420 }),
    mk({ id: 'monday', repeat: 'none', date: monday, doneDates: [monday] }),
    mk({ id: 'tuesday', repeat: 'none', date: tuesday, doneDates: [tuesday] }),
    mk({ id: 'untimed', repeat: 'none', date: tuesday, start: null, duration: 0 }),
    mk({ id: 'undated', date: null }),
  ];
  assert.deepEqual(completionProgress(countedOn(entries, monday), monday), { done: 1, total: 1, ratio: 1, complete: true });
  assert.deepEqual(completionProgress(countedOn(entries, tuesday), tuesday), { done: 1, total: 2, ratio: 0.5, complete: false });
  assert.deepEqual(completionProgress(countedOn(entries, '2026-11-18'), '2026-11-18'), { done: 0, total: 0, ratio: 0, complete: false });
  assert.ok(tasksOn(entries, monday).some((task) => task.kind === 'wake'));
});

export function mk(p: Partial<Task> = {}): Task {
  return { id: 'x', title: 't', icon: 'book' as Task['icon'], color: '#000', date: '2026-11-01', start: 480, duration: 30, repeat: 'daily', doneDates: [], notes: '', subtasks: [], ...p };
}

test('occursOn stops after until', () => {
  const t = mk({ until: '2026-11-30' });
  assert.equal(occursOn(t, '2026-11-30'), true);
  assert.equal(occursOn(t, '2026-12-01'), false);
});

test('occursOn skips skipDates', () => {
  const t = mk({ until: '2026-11-30', skipDates: ['2026-11-10'] });
  assert.equal(occursOn(t, '2026-11-10'), false);
  assert.equal(occursOn(t, '2026-11-11'), true);
});

test('occursOn unchanged without until', () => {
  assert.equal(occursOn(mk(), '2027-05-01'), true);
});
