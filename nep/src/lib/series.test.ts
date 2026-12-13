/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { editFuture, editOccurrence } from './series';
import { occursOn } from './taskSchedule';
import { mk } from './taskSchedule.test';
import { reducer } from '../store';
import { DEFAULT_SETTINGS } from '../store/seed';

const base = () => mk({ id: 's', date: '2026-11-01', until: '2026-11-30', packId: 'p', doneDates: ['2026-11-05', '2026-11-10', '2026-11-20'] });

test('editOccurrence skips the day in the series', () => {
  const [orig, one] = editOccurrence(base(), '2026-11-10', { start: 600 });
  assert.equal(occursOn(orig, '2026-11-10'), false);
  assert.equal(one.repeat, 'none');
  assert.equal(one.date, '2026-11-10');
  assert.equal(one.start, 600);
  assert.notEqual(one.id, 's');
});

test('editOccurrence moves that day\'s completion', () => {
  const [orig, one] = editOccurrence(base(), '2026-11-10', { start: 600 });
  assert.deepEqual(one.doneDates, ['2026-11-10']);
  assert.deepEqual(orig.doneDates, ['2026-11-05', '2026-11-20']);
});

test('editFuture splits doneDates', () => {
  const [old, next] = editFuture(base(), '2026-11-10', { start: 600 });
  assert.equal(old.until, '2026-11-09');
  assert.deepEqual(old.doneDates, ['2026-11-05']);
  assert.equal(next.date, '2026-11-10');
  assert.equal(next.until, '2026-11-30');
  assert.deepEqual(next.doneDates, ['2026-11-10', '2026-11-20']);
  assert.equal(next.start, 600);
  assert.notEqual(next.id, old.id);
});

test('editFuture on first day edits in place', () => {
  const out = editFuture(base(), '2026-11-01', { start: 600 });
  assert.equal(out.length, 1);
  assert.equal(out[0].id, 's');
  assert.equal(out[0].start, 600);
  assert.ok(out.every((t) => !t.until || t.until >= t.date!));
});

test('editFuture keeps packId', () => {
  const [, next] = editFuture(base(), '2026-11-10', { start: 600 });
  assert.equal(next.packId, 'p');
});

test('undo replaces a split edit with the original task without touching unrelated work', () => {
  const before = base();
  const other = mk({ id: 'other' });
  const state = { tasks: [before, other], settings: DEFAULT_SETTINGS };
  for (const after of [editOccurrence(before, '2026-11-10', { duration: 30 }), editFuture(before, '2026-11-10', { duration: 30 }), [{ ...before, title: 'Đã sửa' }]]) {
    const edited = reducer(state, { type: 'replaceTask', id: before.id, tasks: after });
    const undo = { type: 'undoTaskEdit' as const, before, after };
    assert.deepEqual(reducer(edited, undo).tasks, [before, other]);
    const changed = reducer(edited, { type: 'update', id: before.id, patch: { notes: 'Mới hơn' } });
    assert.equal(reducer(changed, undo), changed);
  }
});
