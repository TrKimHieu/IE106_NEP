import type { Pack } from '../content/packs';
import { uid } from '../store/seed';
import type { Task } from '../store/types';
import { occursOn } from './taskSchedule';
import { addDays, parseKey } from './time';

const STEP = 15;

/** Earliest start on a 15-minute step in [wake, sleep) where [s, s+duration) overlaps no timed task on any of the given days. */
export function freeSlot(tasks: Task[], dates: string | string[], duration: number, wake: number, sleep: number): number | null {
  const days = typeof dates === 'string' ? [dates] : dates;
  const busy = tasks
    .filter((t) => t.start !== null && !t.kind && days.some((d) => occursOn(t, d)))
    .map((t) => [t.start!, t.start! + Math.max(t.duration, 1)] as const);
  for (let s = Math.ceil(wake / STEP) * STEP; s + duration <= sleep; s += STEP) {
    // A zero-length task still takes a minute, so two of them never share a start.
    if (busy.every(([a, b]) => s + Math.max(duration, 1) <= a || s >= b)) return s;
  }
  return null;
}

/** The pack's items as repeating tasks starting `start`, each placed in the first free slot. */
export function planPack(pack: Pack, tasks: Task[], start: string, wake: number, sleep: number, color = ''): Task[] {
  const out: Task[] = [];
  const range: string[] = [];
  for (let i = 0; i < pack.days; i++) range.push(addDays(start, i));
  for (const item of pack.items) {
    // Only the days this item actually runs need to be free.
    const runs = range.filter((d) => !item.weekdays?.length || item.weekdays.includes((parseKey(d).getDay() + 6) % 7));
    out.push({
      id: uid(),
      title: item.title,
      icon: item.icon,
      color,
      date: start,
      start: freeSlot([...tasks, ...out], runs, item.duration, wake, sleep),
      duration: item.duration,
      repeat: 'daily',
      ...(item.weekdays ? { days: item.weekdays } : {}),
      until: addDays(start, pack.days - 1),
      packId: pack.id,
      tag: pack.tag,
      doneDates: [],
      notes: pack.blurb,
      subtasks: [],
    });
  }
  return out;
}

const daysBetween = (a: string, b: string) => Math.round((parseKey(b).getTime() - parseKey(a).getTime()) / 86_400_000);

/** Day X of N, % of scheduled pack days completed so far, and the run of completed scheduled days. */
export function packProgress(tasks: Task[], packId: string, today: string): { day: number; total: number; pct: number; streak: number } {
  const own = tasks.filter((t) => t.packId === packId);
  if (!own.length) return { day: 0, total: 0, pct: 0, streak: 0 };
  const start = own.reduce((m, t) => (t.date! < m ? t.date! : m), own[0].date!);
  const end = own.reduce((m, t) => (t.until && t.until > m ? t.until : m), start);
  const total = daysBetween(start, end) + 1;
  const day = Math.min(total, Math.max(0, daysBetween(start, today) + 1));

  // undefined = nothing scheduled that day; otherwise whether every scheduled item is done.
  const complete = (d: string) => {
    const due = own.filter((t) => occursOn(t, d));
    return due.length ? due.every((t) => t.doneDates.includes(d)) : undefined;
  };

  let scheduled = 0, done = 0;
  for (let d = start; d <= end; d = addDays(d, 1)) {
    const c = complete(d);
    if (c === undefined) continue;
    scheduled++;
    if (c) done++;
  }

  let streak = 0;
  for (let d = today < end ? today : end; d >= start; d = addDays(d, -1)) {
    const c = complete(d);
    if (c === undefined) continue;
    if (c) streak++;
    else if (d !== today) break; // today still in progress
  }
  return { day, total, pct: scheduled ? Math.round((done / scheduled) * 100) : 0, streak };
}

/** The running pack (a task of it lasts until today or later) that started most recently, or null. */
export function activePack(tasks: Task[], today: string): string | null {
  let best: { id: string; start: string } | null = null;
  for (const t of tasks) {
    if (!t.packId || !t.until || t.until < today || !t.date) continue;
    if (!best || t.date > best.start) best = { id: t.packId, start: t.date };
  }
  return best?.id ?? null;
}

/**
 * The whole task list after restarting `pack` today. The old run stays as history
 * (ends yesterday, no packId) so its completions still count; the new run is planned
 * as if the old one were gone, so it gets the same free slots.
 */
export function restartPlan(pack: Pack, tasks: Task[], today: string, wake: number, sleep: number): Task[] {
  const old = tasks.filter((t) => t.packId === pack.id);
  const others = tasks.filter((t) => t.packId !== pack.id);
  const kept = old.map(({ packId: _, ...t }) => ({ ...t, until: addDays(today, -1) }));
  return [...others, ...kept, ...planPack(pack, others, today, wake, sleep, old[0]?.color ?? '')];
}
