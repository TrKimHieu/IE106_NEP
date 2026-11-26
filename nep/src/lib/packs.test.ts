/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { PACKS, type Pack } from '../content/packs';
import { activePack, freeSlot, packProgress, planPack, restartPlan } from './packs';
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
