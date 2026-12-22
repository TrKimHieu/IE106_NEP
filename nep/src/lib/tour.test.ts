import assert from 'node:assert/strict';
import { test } from 'node:test';

import { moveTour, STEPS, type TourRun } from '../components/tour/steps';
import { safeTourBounds } from '../components/tour/safeBounds';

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

test('the tour is five steps and starts on the schedule', () => {
  assert.equal(STEPS.length, 5);
  assert.equal(STEPS[0].screen, '/');
});

test('moving on walks every step, then ends', () => {
  let run: TourRun | null = { index: 0, origin: 'profile' };
  const seen: number[] = [];
  while (run) { seen.push(run.index); run = moveTour(run, 1); }
  assert.deepEqual(seen, [0, 1, 2, 3, 4]);
});

test('going back stops at the first step', () => {
  assert.equal(moveTour({ index: 2, origin: 'onboarding' }, -1)?.index, 1);
  assert.equal(moveTour({ index: 0, origin: 'onboarding' }, -1)?.index, 0);
});
