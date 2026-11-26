/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { PACKS, type Pack } from '../content/packs';
import { activePack, freeSlot, packLevel, packProgress, planPack, restartPlan, retire } from './packs';
import { occursOn } from './taskSchedule';
import { addDays } from './time';
import { mk } from './taskSchedule.test';

const D = '2026-11-23'; // Monday

test('freeSlot avoids timed tasks', () => {
  const busy = mk({ date: D, repeat: 'none', start: 420, duration: 60 });
  assert.equal(freeSlot([busy], D, 30, 420, 1320), 480);
});

test('freeSlot full day returns null', () => {
  const busy = mk({ date: D, repeat: 'none', start: 420, duration: 900 });
  assert.equal(freeSlot([busy], D, 30, 420, 1320), null);
});

const pack: Pack = {
  id: 'p', title: 'P', topic: 'Ngoại ngữ', days: 30, tag: 'Học', blurb: '', resources: [],
  items: [{ title: 'A', icon: 'book', duration: 30 }, { title: 'B', icon: 'book', duration: 30 }],
};

test('planPack sets until and packId', () => {
  const out = planPack(pack, [], D, 420, 1320);
  assert.equal(out.length, 2);
  for (const t of out) {
    assert.equal(t.until, '2026-12-22');
    assert.equal(t.packId, 'p');
    assert.equal(t.tag, 'Học');
    assert.equal(t.repeat, 'daily');
  }
});

test('planPack items do not overlap each other', () => {
  const [a, b] = planPack(pack, [], D, 420, 1320);
  assert.equal(a.start, 420);
  assert.equal(b.start, 450);
});

test('planPack with no free slot leaves start null', () => {
  const busy = mk({ date: D, repeat: 'none', start: 420, duration: 900 });
  assert.equal(planPack(pack, [busy], D, 420, 1320)[0].start, null);
});

test('packProgress skips rest days', () => {
  // Mon/Wed/Fri pack; done Mon 23 and Wed 25; today Fri 27 not yet done.
  const t = mk({ packId: 'p', date: D, until: '2026-12-22', days: [0, 2, 4], doneDates: ['2026-11-23', '2026-11-25'] });
  const p = packProgress([t], 'p', '2026-11-27');
  assert.equal(p.streak, 2);
  assert.equal(p.day, 5);
  assert.equal(p.total, 30);
});

test('packProgress breaks streak on a missed scheduled day', () => {
  const t = mk({ packId: 'p', date: D, until: '2026-12-22', days: [0, 2, 4], doneDates: ['2026-11-23'] });
  assert.equal(packProgress([t], 'p', '2026-11-27').streak, 0);
});

test('PACKS ids unique', () => {
  assert.equal(new Set(PACKS.map((p) => p.id)).size, PACKS.length);
  assert.ok(PACKS.length >= 6);
});

test('planPack avoids tasks on later days of the pack', () => {
  // Nothing at 07:00 on the join day, but a Mon–Fri 07:00 task starts tomorrow.
  const later = mk({ date: '2026-11-24', repeat: 'daily', days: [0, 1, 2, 3, 4], start: 420, duration: 60 });
  const [a] = planPack(pack, [later], D, 420, 1320);
  assert.equal(a.start, 480);
});

const rPack = PACKS[0]; // 30 days, so a run started 11-10 still runs on 11-26
const oldRun = () => planPack(rPack, [], '2026-11-10', 420, 1380).map((t, i) => (i === 0 ? { ...t, doneDates: ['2026-11-10', '2026-11-11'] } : t));

test('activePack picks the running pack', () => {
  assert.equal(activePack(oldRun(), '2026-11-26'), rPack.id);
  assert.equal(activePack([], '2026-11-26'), null);
});

test('restartPlan keeps history and starts a fresh run today', () => {
  const old = oldRun();
  const next = restartPlan(rPack, old, '2026-11-26', 420, 1380);
  const kept = next.filter((t) => old.some((o) => o.id === t.id));
  assert.equal(kept.length, old.length);
  assert.ok(kept.every((t) => t.packId === undefined && t.until === '2026-11-25'));
  assert.deepEqual(kept[0].doneDates, ['2026-11-10', '2026-11-11']);
  const fresh = next.filter((t) => t.packId === rPack.id);
  assert.equal(fresh.length, rPack.items.length);
  assert.ok(fresh.every((t) => t.date === '2026-11-26'));
});

test('restart plans slots as if the old run were gone', () => {
  const old = oldRun();
  const fresh = restartPlan(rPack, old, '2026-11-26', 420, 1380).filter((t) => t.packId === rPack.id);
  assert.deepEqual(fresh.map((t) => t.start), old.map((t) => t.start));
});

// A whole 30-day run from `start`, with every scheduled item done for the first round(30 * ratio) days.
const fullRun = (start: string, ratio: number) => {
  const doneDays = Array.from({ length: Math.round(30 * ratio) }, (_, i) => addDays(start, i));
  return planPack(rPack, [], start, 420, 1380).map((t) => ({ ...t, doneDates: doneDays.filter((d) => occursOn(t, d)) }));
};

test('retire keeps past days as history and drops never-run tasks', () => {
  const run = oldRun(); // started 11-10
  const kept = retire(run, '2026-11-26');
  assert.equal(kept.length, run.length);
  assert.ok(kept.every((t) => t.packId === undefined && t.packRun === rPack.id && t.until === '2026-11-25'));
  assert.deepEqual(retire(planPack(rPack, [], '2026-11-26', 420, 1380), '2026-11-26'), []);
});

test('retire never extends a run that already ended', () => {
  assert.ok(retire(fullRun('2026-10-01', 1), '2026-11-26').every((t) => t.until === '2026-10-30'));
});

test('a full run at 80% or more counts as one level', () => {
  assert.equal(packLevel(fullRun('2026-10-01', 0.8), rPack, '2026-11-26'), 1); // ended, still linked
  assert.equal(packLevel(fullRun('2026-10-01', 0.7), rPack, '2026-11-26'), 0);
  assert.equal(packLevel(retire(fullRun('2026-10-01', 1), '2026-11-26'), rPack, '2026-11-26'), 1); // retired
});

test('a run cut short does not count, even at 100% so far', () => {
  const cut = retire(fullRun('2026-11-10', 1).map((t) => ({ ...t, doneDates: t.doneDates.filter((d) => d < '2026-11-26') })), '2026-11-26');
  assert.equal(packLevel(cut, rPack, '2026-11-26'), 0);
});

test('restart adds 5 minutes per level, cumulatively', () => {
  const second = restartPlan(rPack, fullRun('2026-10-01', 1), '2026-11-01', 420, 1380);
  assert.deepEqual(second.filter((t) => t.packId === rPack.id).map((t) => t.duration), rPack.items.map((i) => i.duration + 5));
  // finish the second run, restart again: +10, not +15
  const days2 = Array.from({ length: 30 }, (_, i) => addDays('2026-11-01', i));
  const done2 = second.map((t) => (t.packId === rPack.id ? { ...t, doneDates: days2.filter((d) => occursOn(t, d)) } : t));
  const third = restartPlan(rPack, done2, '2026-12-01', 420, 1380).filter((t) => t.packId === rPack.id);
  assert.deepEqual(third.map((t) => t.duration), rPack.items.map((i) => i.duration + 10));
});

test('retire keeps today when today was already done', () => {
  const run = oldRun().map((t, i) => (i === 0 ? { ...t, doneDates: [...t.doneDates, '2026-11-26'] } : t));
  const kept = retire(run, '2026-11-26');
  assert.equal(kept[0].until, '2026-11-26');
  assert.equal(kept[1].until, '2026-11-25');
});
