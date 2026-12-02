import type { Task } from '../store/types';
import { freeSlot } from './packs';
import { addDays } from './time';

export type Move = { id: string; date: string; start: number | null };

/**
 * Undone one-off tasks that are late: any from an earlier day (timed or not), or
 * today's timed ones that already ended. Oldest first, untimed last within a day.
 */
export function overdueTasks(tasks: Task[], today: string, now: number): Task[] {
  return tasks
    .filter((t) => t.repeat === 'none' && !t.kind && t.date !== null && !t.doneDates.includes(t.date)
      && (t.date < today || (t.date === today && t.start !== null && t.start + t.duration < now)))
    .sort((a, b) => a.date!.localeCompare(b.date!) || (a.start ?? Infinity) - (b.start ?? Infinity));
}

/** Where each late task goes: a free slot after now today, else tomorrow, else untimed tomorrow. */
export function replan(tasks: Task[], today: string, now: number, wake: number, sleep: number): Move[] {
  const tomorrow = addDays(today, 1);
  let working = tasks;
  const moves: Move[] = [];
  for (const t of overdueTasks(tasks, today, now)) {
    const todayAt = freeSlot(working, today, t.duration, Math.max(wake, now), sleep);
    const move: Move = todayAt !== null
      ? { id: t.id, date: today, start: todayAt }
      : { id: t.id, date: tomorrow, start: freeSlot(working, tomorrow, t.duration, wake, sleep) };
    moves.push(move);
    // Later tasks must see this one in its new slot so two late tasks never share a time.
    working = working.map((x) => (x.id === t.id ? { ...x, date: move.date, start: move.start } : x));
  }
  return moves;
}

/** Undo patches for a replan: only tasks still exactly where it put them and not done there since. */
export function undoPatches(tasks: Task[], moves: Move[], before: Move[]): { id: string; patch: Partial<Task> }[] {
  return moves.flatMap((m) => {
    const t = tasks.find((x) => x.id === m.id);
    const old = before.find((b) => b.id === m.id);
    if (!t || !old || t.date !== m.date || t.start !== m.start || t.doneDates.includes(m.date)) return [];
    return [{ id: m.id, patch: { date: old.date, start: old.start } }];
  });
}
