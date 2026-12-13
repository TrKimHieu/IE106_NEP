/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';

import type { State } from '../store/types';
import { reducer } from '../store';
import { DEFAULT_SETTINGS } from '../store/seed';
import { migrateState } from './migrate';
import { mk } from './taskSchedule.test';

const old = (onboarded: boolean): State =>
  ({ tasks: [mk({ id: 'a', doneDates: ['2026-11-02'] }), mk({ id: 'w', kind: 'wake' })], settings: { onboarded } }) as unknown as State;

test('migrateState fills tag', () => {
  const s = migrateState(old(true));
  assert.equal(s.tasks[0].tag, 'Cá nhân');
  assert.equal(s.tasks[1].tag, 'Nghỉ ngơi');
  assert.deepEqual(s.settings.tags, ['Học', 'Tập luyện', 'Công việc', 'Cá nhân', 'Nghỉ ngơi']);
});

test('migrateState keeps tasks', () => {
  const s = migrateState(old(true));
  assert.equal(s.tasks.length, 2);
  assert.deepEqual(s.tasks[0].doneDates, ['2026-11-02']);
});

test('migrateState logs in onboarded users', () => {
  assert.equal(migrateState(old(true)).settings.session?.name, 'Khách');
});

test('migrateState fresh user', () => {
  assert.equal(migrateState(old(false)).settings.session, null);
});

test('migrateState keeps existing tag and session', () => {
  const s = old(true);
  s.tasks[0].tag = 'Học';
  s.settings.session = { email: 'a@b.c', name: 'a' };
  const m = migrateState(s);
  assert.equal(m.tasks[0].tag, 'Học');
  assert.equal(m.settings.session?.email, 'a@b.c');
});

test('registration reopens setup on a used device while login keeps completed setup', () => {
  const state = { tasks: old(true).tasks, settings: { ...DEFAULT_SETTINGS, onboarded: true, name: 'Người cũ' } };
  const session = { email: 'new@example.com', name: 'Người mới' };
  const registered = reducer(state, { type: 'login', session, registering: true });
  assert.equal(registered.settings.onboarded, false);
  assert.equal(registered.settings.name, session.name);
  assert.deepEqual(registered.settings.session, session);
  assert.equal(registered.tasks, state.tasks);
  assert.equal(reducer(state, { type: 'login', session }).settings.onboarded, true);
});
