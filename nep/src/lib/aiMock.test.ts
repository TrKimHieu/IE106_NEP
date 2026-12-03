/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { freeMinutes, intentOf, lateTasks, mockPlan, replyFor, shiftItem } from './aiMock';
import { mk } from './taskSchedule.test';

const DAY = '2026-12-03';
const noOverlap = (ts: { start: number | null; duration: number }[]) => {
  const r = ts.map((t) => [t.start!, t.start! + t.duration] as const);
  r.forEach(([a, b], i) => r.forEach(([c, d], j) => i !== j && assert.ok(b <= c || d <= a, 'overlap')));
};

test('canned plan fits wake..sleep, 5-minute steps, no overlap', () => {
  const busy = mk({ date: DAY, start: 9 * 60, duration: 120 });
  const plan = mockPlan('today', [busy], [], DAY, 420, 1350, 0);
  assert.ok(plan.length >= 3);
  for (const p of plan) {
    assert.equal(p.task.start! % 5, 0);
    assert.ok(p.task.start! >= 420 && p.task.start! + p.task.duration <= 1350);
  }
  noOverlap([busy, ...plan.map((p) => p.task)]);
});

test('today never schedules in the past', () => {
  const plan = mockPlan('today', [], [], DAY, 420, 1350, 15 * 60 + 7);
  assert.ok(plan.every((p) => p.task.start! >= 15 * 60 + 10));
});

test('inbox prompt places only inbox tasks, marked', () => {
  const inbox = mk({ date: null, start: null, duration: 30, repeat: 'none', id: 'inbox1', title: 'Giặt đồ' });
  const plan = mockPlan('inbox', [inbox], [inbox], DAY, 420, 1350, 0);
  assert.deepEqual(plan.map((p) => [p.task.id, p.status, p.task.date]), [['inbox1', 'inbox', DAY]]);
});

test('study prompt is just study + gym', () => {
  assert.deepEqual(mockPlan('study', [], [], DAY, 420, 1350, 0).map((p) => p.task.title), ['Ôn IE106', 'Tập gym']);
});

test('late prompt moves an unticked one-off task, not repeating ones, past now', () => {
  const late = mk({ id: 'late1', date: DAY, start: 600, duration: 60, repeat: 'none' });
  const daily = mk({ id: 'd', date: DAY, start: 540, duration: 30 });
  const done = mk({ id: 'ok', date: DAY, start: 480, duration: 30, repeat: 'none', doneDates: [DAY] });
  assert.deepEqual(lateTasks([late, daily, done], DAY, 900).map((t) => t.id), ['late1']);
  const plan = mockPlan('late', [late, daily, done], [], DAY, 420, 1350, 900);
  assert.equal(plan[0].status, 'moved');
  assert.ok(plan[0].task.start! >= 900);
});

test('reply lists tasks in card order and names the day when empty', () => {
  const plan = mockPlan('study', [], [], DAY, 420, 1350, 0);
  assert.match(replyFor('study', plan, DAY), /Ôn IE106 lúc 07:00, Tập gym lúc 08:30/);
  assert.match(replyFor('late', [], '2030-01-05'), /^Ngày 05\/01 không có việc nào trễ/);
});

test('shiftItem moves to the next free slot and skips taken ones', () => {
  const plan = mockPlan('study', [], [], DAY, 420, 1350, 0); // IE106 07:00-08:30, gym 08:30-09:15
  const moved = shiftItem(plan, plan[1].task.id, [], DAY, 420, 1350, 0);
  const gym = moved.find((p) => p.task.title === 'Tập gym')!;
  assert.equal(gym.task.start, 8 * 60 + 45);
  noOverlap(moved.map((p) => p.task));
});

test('free text and voice fall back to the today plan', () => {
  assert.equal(intentOf('Xếp Hộp chờ'), 'inbox');
  assert.equal(intentOf('abc xyz'), 'today');
});

test('free minutes subtracts timed tasks after now', () => {
  assert.equal(freeMinutes([mk({ date: DAY, start: 600, duration: 60 })], DAY, 420, 1320, 0), 840);
});
