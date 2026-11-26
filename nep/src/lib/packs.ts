import type { Pack } from '../content/packs';
import { uid } from '../store/seed';
import type { Task } from '../store/types';
import { occursOn } from './taskSchedule';
import { addDays, parseKey } from './time';

const STEP = 15;

/** Earliest start on a 15-minute step in [wake, sleep) where [s, s+duration) overlaps no timed task that day. */
export function freeSlot(tasks: Task[], date: string, duration: number, wake: number, sleep: number): number | null {
  const busy = tasks
    .filter((t) => t.start !== null && !t.kind && occursOn(t, date))
    .map((t) => [t.start!, t.start! + Math.max(t.duration, 1)] as const);
  for (let s = Math.ceil(wake / STEP) * STEP; s + duration <= sleep; s += STEP) {
    if (busy.every(([a, b]) => s + duration <= a || s >= b)) return s;
  }
  return null;
}

/** The pack's items as repeating tasks starting `start`, each placed in the first free slot. */
export function planPack(pack: Pack, tasks: Task[], start: string, wake: number, sleep: number, color = ''): Task[] {
  const out: Task[] = [];
  for (const item of pack.items) {
    out.push({
      id: uid(),
      title: item.title,
      icon: item.icon,
      color,
      date: start,
      start: freeSlot([...tasks, ...out], start, item.duration, wake, sleep),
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
