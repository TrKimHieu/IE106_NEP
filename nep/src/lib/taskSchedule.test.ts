/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';

import type { Task } from '../store/types';
import { doneOn, occursOn } from './taskSchedule';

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

test('doneOn excludes wake/sleep anchors and unscheduled/skipped tasks', () => {
  const day = '2026-11-10';
  const items = [
    mk({ id: 'a', doneDates: [day] }),
    mk({ id: 'wake', kind: 'wake', doneDates: [day] }),
    mk({ id: 'sleep', kind: 'sleep', doneDates: [day] }),
    mk({ id: 'skip', skipDates: [day], doneDates: [day] }),
  ];
  assert.equal(doneOn(items, day), 1);
});
