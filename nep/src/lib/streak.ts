import type { Task } from '../store/types';
import { occursOn } from './taskSchedule';
import { addDays, parseKey } from './time';

export type DayStatus = 'done' | 'rest';
export type StreakHistory = { current: number; best: number; restLeft: number; status: Record<string, DayStatus> };

/** Done days in a row that earn one rest day, and the most rest days a streak can hold. */
export const REST_EVERY = 7;
export const REST_MAX = 2;

const real = (tasks: Task[]) => tasks.filter((t) => !t.kind);

/** Completions that count: a real task (not wake/sleep), done on a day it was scheduled. */
export function completions(tasks: Task[]): { task: Task; date: string }[] {
  return real(tasks).flatMap((task) => task.doneDates.filter((d) => occursOn(task, d)).map((date) => ({ task, date })));
}

/**
 * Walks every day from the first completion to `today`. A missed gap is bridged
 * only when the streak holds enough rest days for the whole gap; otherwise the
 * streak resets and its rest days are lost. Today not done yet is not a miss.
 */
export function streakHistory(tasks: Task[], today: string): StreakHistory {
  const done = new Set(completions(tasks).map((c) => c.date).filter((d) => d <= today));
  const status: Record<string, DayStatus> = {};
  if (!done.size) return { current: 0, best: 0, restLeft: 0, status };

  let run = 0, doneInRun = 0, rest = 0, gap = 0, best = 0;
  // Settle a pending gap: bridge it with rest days, or reset the streak.
  const settle = (until: string) => {
    if (!gap) return;
    if (gap <= rest) {
      for (let i = 1; i <= gap; i++) status[addDays(until, -i)] = 'rest';
      run += gap;
      rest -= gap;
    } else {
      run = 0; doneInRun = 0; rest = 0;
    }
    gap = 0;
  };
  const markDone = (d: string) => {
    settle(d);
    status[d] = 'done';
    run++; doneInRun++;
    if (doneInRun % REST_EVERY === 0) rest = Math.min(REST_MAX, rest + 1);
    best = Math.max(best, run);
  };

  const first = [...done].sort()[0];
  for (let d = first; d < today; d = addDays(d, 1)) {
    if (done.has(d)) markDone(d);
    else if (run > 0) gap++;
  }
  if (done.has(today)) markDone(today);
  else settle(today);

  best = Math.max(best, run);
  return { current: run, best, restLeft: run > 0 ? rest : 0, status };
}

/** Full days missed in a row before a user counts as away. */
export const ABSENCE_DAYS = 3;

const doneDays = (tasks: Task[], today: string) => [...new Set(completions(tasks).map((c) => c.date))].filter((d) => d <= today).sort();
// Full days strictly between two date keys.
const missedBetween = (a: string, b: string) => Math.round((parseKey(b).getTime() - parseKey(a).getTime()) / 86_400_000) - 1;

/** The user's current absence, if they have finished something before and then missed ABSENCE_DAYS or more full days. */
export function absence(tasks: Task[], today: string): { lastDone: string; days: number } | null {
  const days = doneDays(tasks, today);
  const lastDone = days[days.length - 1];
  if (!lastDone || lastDone === today) return null;
  const missed = missedBetween(lastDone, today);
  return missed >= ABSENCE_DAYS ? { lastDone, days: missed } : null;
}

/** Whether the user ever finished something after an absence. */
export function cameBack(tasks: Task[], today: string): boolean {
  const days = doneDays(tasks, today);
  return days.some((d, i) => i > 0 && missedBetween(days[i - 1], d) >= ABSENCE_DAYS);
}
