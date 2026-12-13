/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { PACKS } from '../content/packs';
import { BADGES, badgeProgress, highestBadges, unlocked } from './badges';
import { planPack, retire } from './packs';
import { occursOn } from './taskSchedule';
import { addDays } from './time';
import { mk } from './taskSchedule.test';

const TODAY = '2026-11-26';
const get = (id: string) => BADGES.find((b) => b.id === id)!;
const days = (n: number) => Array.from({ length: n }, (_, i) => {
  const d = new Date(2026, 10, 26 - i);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
});

test('badge ids unique, about ten', () => {
  assert.equal(new Set(BADGES.map((b) => b.id)).size, BADGES.length);
  assert.ok(BADGES.length >= 9 && BADGES.length <= 12);
});

test('no history unlocks nothing', () => {
  assert.deepEqual(unlocked([], TODAY), []);
});

test('first task flips at one completion', () => {
  assert.equal(get('first').check([mk({ date: '2026-11-01' })], TODAY).done, false);
  assert.equal(get('first').check([mk({ date: '2026-11-01', doneDates: [TODAY] })], TODAY).done, true);
});

test('streak badges use consecutive days', () => {
  const t = mk({ date: '2026-10-01', doneDates: days(7) });
  assert.equal(get('streak3').check([t], TODAY).done, true);
  assert.equal(get('streak7').check([t], TODAY).done, true);
  const s30 = get('streak30').check([t], TODAY);
  assert.equal(s30.done, false);
  assert.deepEqual([s30.have, s30.goal], [7, 30]);
});

test('achievement tiles show the highest earned level without losing earlier milestones', () => {
  const streak = (n: number) => badgeProgress([mk({ date: '2026-10-01', doneDates: days(n) })], TODAY)
    .filter(({ current }) => current.badge.track === 'streak');
  assert.equal(streak(0)[0].current.badge.id, 'streak3');
  assert.equal(streak(3)[0].current.badge.id, 'streak3');
  assert.equal(streak(7).length, 1);
  assert.equal(streak(7)[0].current.badge.id, 'streak7');
  assert.deepEqual(streak(7)[0].levels.map(({ state }) => state.done), [true, true, false]);
  assert.equal(streak(30)[0].current.badge.id, 'streak30');
});

test('summaries keep the highest eligible level in each track', () => {
  assert.deepEqual(highestBadges(['streak3', 'streak7', 'tasks50', 'tasks200', 'packJoin']).map((b) => b.id),
    ['streak7', 'tasks200', 'packJoin']);
});

test('future dated completions do not unlock completion or time badges early', () => {
  const task = mk({ start: 22 * 60, doneDates: [addDays(TODAY, 1)] });
  assert.equal(get('first').check([task], TODAY).done, false);
  assert.equal(get('owl').check([task], TODAY).done, false);
});

test('task count badge progress', () => {
  const t = mk({ date: '2026-10-01', doneDates: days(12) });
  const b = get('tasks50').check([t], TODAY);
  assert.deepEqual([b.done, b.have, b.goal], [false, 12, 50]);
});

test('night owl and early bird by start time', () => {
  assert.equal(get('owl').check([mk({ date: '2026-11-01', start: 22 * 60 + 30, doneDates: [TODAY] })], TODAY).done, true);
  assert.equal(get('owl').check([mk({ date: '2026-11-01', start: 21 * 60, doneDates: [TODAY] })], TODAY).done, false);
  assert.equal(get('bird').check([mk({ date: '2026-11-01', start: 6 * 60, doneDates: [TODAY] })], TODAY).done, true);
});

test('pack badges', () => {
  const joined = mk({ packId: 'p', date: '2026-11-25', until: '2026-11-26', doneDates: ['2026-11-25'] });
  assert.equal(get('packJoin').check([joined], TODAY).done, true);
  assert.equal(get('packDone').check([joined], TODAY).done, false);
  const finished = { ...joined, doneDates: ['2026-11-25', '2026-11-26'] };
  assert.equal(get('packDone').check([finished], TODAY).done, true);
});

test('streak badge counts a bridged rest day', () => {
  // 14 oldest days done (earns 2 rest days), TODAY-15 missed, last 15 days done: run of 30 only with the rest day
  const done = days(30).filter((_, i) => i !== 15);
  const t = mk({ date: '2026-10-01', doneDates: done });
  assert.equal(get('streak30').check([t], TODAY).done, true);
});

// regression guard: already passes today, must keep passing
test('wake-only history unlocks no streak badge', () => {
  const t = mk({ kind: 'wake', date: '2026-10-01', doneDates: days(7) });
  assert.equal(get('streak3').check([t], TODAY).done, false);
});

test('comeback badge unlocks after a three-day gap', () => {
  assert.equal(get('comeback').check([mk({ date: '2026-10-01', doneDates: ['2026-11-20', '2026-11-24'] })], TODAY).done, true);
  assert.equal(get('comeback').check([mk({ date: '2026-10-01', doneDates: days(5) })], TODAY).done, false);
});

test('pack badges survive a restart or leave', () => {
  const pack = PACKS[0];
  const all = Array.from({ length: pack.days }, (_, i) => addDays('2026-10-01', i));
  const full = planPack(pack, [], '2026-10-01', 420, 1380).map((t) => ({ ...t, doneDates: all.filter((d) => occursOn(t, d)) }));
  const kept = retire(full, TODAY);
  assert.equal(get('packDone').check(kept, TODAY).done, true);
  assert.equal(get('packJoin').check(kept, TODAY).done, true);
});

test('a run cut short is not a finished pack, even at 100% so far', () => {
  const pack = PACKS[0];
  const run = planPack(pack, [], '2026-11-20', 420, 1380).map((t) => ({ ...t, doneDates: ['2026-11-20', '2026-11-21'].filter((d) => occursOn(t, d)) }));
  assert.equal(get('packDone').check(retire(run, '2026-11-22'), TODAY).done, false);
});
