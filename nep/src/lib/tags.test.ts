/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { reducer } from '../store/index';
import { DEFAULT_SETTINGS } from '../store/seed';
import type { State } from '../store/types';
import { tagCounts } from './tags';
import { mk } from './taskSchedule.test';

const st = (): State => ({ tasks: [mk({ id: 'a', tag: 'Học' }), mk({ id: 'b', tag: 'Học' }), mk({ id: 'c', tag: 'Tập luyện' })], settings: { ...DEFAULT_SETTINGS } });

test('tagCounts counts per tag', () => {
  assert.deepEqual(tagCounts(st().tasks, ['Học', 'Tập luyện', 'Cá nhân']), [
    { tag: 'Học', count: 2 },
    { tag: 'Tập luyện', count: 1 },
    { tag: 'Cá nhân', count: 0 },
  ]);
});

test('renameTag updates tasks', () => {
  const s = reducer(st(), { type: 'renameTag', from: 'Học', to: 'Học tập' });
  assert.equal(s.tasks[0].tag, 'Học tập');
  assert.ok(s.settings.tags.includes('Học tập') && !s.settings.tags.includes('Học'));
});

test('deleteTag moves tasks to Cá nhân', () => {
  const s = reducer(st(), { type: 'deleteTag', name: 'Học' });
  assert.equal(s.tasks[0].tag, 'Cá nhân');
  assert.ok(!s.settings.tags.includes('Học'));
});

test('deleteTag refuses Cá nhân', () => {
  const before = st();
  assert.equal(reducer(before, { type: 'deleteTag', name: 'Cá nhân' }), before);
});

test('addTag ignores duplicates and blanks', () => {
  const s0 = st();
  assert.equal(reducer(s0, { type: 'addTag', name: '  ' }), s0);
  assert.equal(reducer(s0, { type: 'addTag', name: 'Học' }), s0);
  assert.ok(reducer(s0, { type: 'addTag', name: ' Thiền ' }).settings.tags.includes('Thiền'));
});
