import assert from 'node:assert/strict';
import { test } from 'node:test';

import { advanceTour, STEPS, type TourRun, type TourTargetId } from '../components/tour/steps';
import { safeTourBounds } from '../components/tour/safeBounds';

function at(target: TourTargetId): TourRun {
  return { index: STEPS.findIndex((step) => (step.target as readonly string[]).includes(target)), origin: 'profile' };
}

test('tour dialogue clears the notch, landscape cutouts and keyboard', () => {
  const frame = { x: 0, y: 0, width: 780, height: 375 };
  const insets = { top: 52, bottom: 30, left: 44, right: 44 };
  assert.deepEqual(safeTourBounds(frame, frame, insets, 780, 270, 1), {
    left: 60, top: 68, right: 720, bottom: 254,
  });
  const modal = { x: 0, y: 60, width: 780, height: 280 };
  assert.equal(safeTourBounds(modal, frame, insets, 780, 280, 1).top, 16);
  assert.equal(safeTourBounds(frame, { ...frame, height: 0 }, insets, 780, 375, 1).bottom, 329);
});

test('tour opens on the schedule and practices the Inbox before saving a dated task', () => {
  assert.equal(STEPS[0].screen, '/');
  assert.equal(STEPS[0].target[0], 'calendar.sample');
  const inbox = at('task.inbox');
  assert.equal(advanceTour(inbox, 'task.save', 'practice-id'), inbox);
  assert.equal(advanceTour(inbox, 'task.inbox').index, at('task.returnToday').index);
  assert.ok(at('task.color').index < at('task.save').index);
});

test('tour ignores wrong and repeated actions, and only introductions accept Next', () => {
  const start = at('tab.dashboard');
  assert.equal(advanceTour(start, 'tab.explore'), start);
  assert.equal(advanceTour(start, 'next'), start);
  const hero = advanceTour(start, 'tab.dashboard');
  assert.equal(hero.index, start.index + 1);
  assert.equal(advanceTour(hero, 'tab.dashboard'), hero);
  assert.equal(advanceTour(hero, 'next').index, hero.index + 1);
});

test('tour waits for a saved task and only accepts completion of that task', () => {
  const save = at('task.save');
  assert.equal(advanceTour(save, 'task.save'), save);
  const done = advanceTour(save, 'task.save', 'practice-id');
  assert.equal(done.taskId, 'practice-id');
  assert.equal(advanceTour(done, 'task.done', 'wrong-id'), done);
  const search = advanceTour(done, 'task.done', 'practice-id');
  assert.equal(search.index, done.index + 1);
  assert.equal(advanceTour(search, 'task.done', 'practice-id'), search);
});

test('typing alone does not advance the task and search steps', () => {
  const name = at('task.name');
  const search = at('search.input');
  assert.equal(advanceTour(name, 'task.name'), name);
  assert.equal(advanceTour(search, 'search.input'), search);
  assert.equal(advanceTour(name, 'task.next').index, name.index + 1);
  assert.equal(advanceTour(search, 'search.result').index, search.index + 1);
});
