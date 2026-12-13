import assert from 'node:assert/strict';
import { test } from 'node:test';

import { PACKS } from '../content/packs';
import { seedState } from '../store/seed';
import { planPack } from './packs';
import { occursOn, tasksOn } from './taskSchedule';
import { addDays, todayKey } from './time';

test('the starter week has a busy, conflict-free schedule with room for every starter pack', () => {
  const { tasks, settings } = seedState();
  const today = todayKey();
  for (let offset = 0; offset < 7; offset++) {
    const date = addDays(today, offset);
    const timed = tasksOn(tasks, date).filter((task) => !task.kind);
    let lastEnd = settings.wake;
    let occupied = 0;
    for (const task of timed) {
      assert.ok(task.start !== null && task.start >= lastEnd, `${date}: ${task.title}`);
      lastEnd = task.start + task.duration;
      occupied += task.duration;
    }
    assert.ok(lastEnd <= settings.sleep);
    const free = settings.sleep - settings.wake - occupied;
    assert.ok(free >= 60 && free <= 180, `${date}: ${free} minutes free`);
  }

  for (const task of tasks) {
    assert.ok(task.doneDates.every((date) => occursOn(task, date)), task.title);
  }

  for (const pack of PACKS) {
    const plan = planPack(pack, tasks, today, settings.wake, settings.sleep);
    assert.equal(plan.length, pack.items.length, pack.title);
    assert.ok(plan.every((task) => task.start !== null), pack.title);
  }
});
