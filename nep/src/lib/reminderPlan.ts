import type { Task } from '../store/types';
import { occursOn } from './taskSchedule';
import { addDays, fmtTime, parseKey } from './time';

/** Minutes before start when a task has no reminder choice of its own. */
export const DEFAULT_LEAD = 5;
/** Days ahead to schedule; re-synced on every launch and every task change. */
export const HORIZON = 7;
/** A habit done this many days is settled and no longer reminded. */
export const SETTLED_DAYS = 21;
/** Below this many days a habit is reminded every day; up to SETTLED_DAYS, every other day. */
export const DAILY_UNTIL = 7;

export type Reminder = { taskId: string; date: string; at: Date; title: string; body: string };

/**
 * Scheduled days of `task` done in a row before `before`. One missed scheduled day
 * is skipped (not counted, not a break); two missed in a row end the run.
 */
export function habitRun(task: Task, before: string): number {
  if (!task.date) return 0;
  let n = 0, missed = 0;
  for (let d = addDays(before, -1); d >= task.date; d = addDays(d, -1)) {
    if (!occursOn(task, d)) continue;
    if (task.doneDates.includes(d)) { n++; missed = 0; continue; }
    if (++missed >= 2) break;
  }
  return n;
}

export function remindOn(run: number): boolean {
  return run < DAILY_UNTIL || (run < SETTLED_DAYS && run % 2 === 0);
}

/** Every reminder due in the next HORIZON days, after `now`. */
export function reminderPlan(tasks: Task[], today: string, now: Date): Reminder[] {
  const out: Reminder[] = [];
  const runs = new Map(tasks.map((t) => [t.id, t.repeat === 'daily' ? habitRun(t, today) : 0]));
  for (let i = 0; i < HORIZON; i++) {
    const date = addDays(today, i);
    for (const t of tasks) {
      if (t.start === null || t.kind || t.remindBefore === null || t.doneDates.includes(date) || !occursOn(t, date)) continue;
      if (t.repeat === 'daily' && !remindOn(runs.get(t.id)! + i)) continue;
      const at = parseKey(date);
      at.setMinutes(t.start - (t.remindBefore ?? DEFAULT_LEAD));
      if (at.getTime() <= now.getTime()) continue;
      out.push({ taskId: t.id, date, at, title: t.title, body: `Bắt đầu lúc ${fmtTime(t.start)}` });
    }
  }
  return out;
}

/** Whether finishing `task` on `date` is exactly the day it becomes a settled habit. */
export function settledToday(task: Task, date: string): boolean {
  return task.repeat === 'daily' && habitRun(task, addDays(date, 1)) === SETTLED_DAYS;
}

/** Done from a notification only marks a task that exists and is not done yet, so replays are harmless. */
export function shouldMarkDone(tasks: Task[], taskId: string, date: string): boolean {
  const t = tasks.find((x) => x.id === taskId);
  return !!t && !t.doneDates.includes(date);
}

/** Tasks with `date` added to the task's doneDates; a second call changes nothing. */
export function markDoneOn(tasks: Task[], taskId: string, date: string): Task[] {
  return tasks.map((t) => (t.id === taskId && !t.doneDates.includes(date) ? { ...t, doneDates: [...t.doneDates, date] } : t));
}

/** A snoozed reminder no longer makes sense once its task is done, deleted, or reminders are off. */
export function staleSnooze(tasks: Task[], data: { taskId?: string; date?: string }, on: boolean): boolean {
  return !on || !data.taskId || !data.date || !shouldMarkDone(tasks, data.taskId, data.date);
}

/** Wraps an async job so overlapping calls run one at a time, in call order; a failure does not block the next call. */
export function serial<A>(fn: (arg: A) => Promise<void>): (arg: A) => Promise<void> {
  let last: Promise<unknown> = Promise.resolve();
  return (arg) => {
    const next = last.catch(() => {}).then(() => fn(arg));
    last = next;
    return next;
  };
}
