import type { Task } from '../store/types';
import { BADGES, unlocked } from './badges';
import { periodRange, periodSummary } from './stats';
import { addDays } from './time';

export type Wrapped = {
  hasData: boolean;
  monthLabel: string;
  totalMinutes: number;
  topTag: { tag: string; minutes: number; pct: number | null } | null;
  bestDay: string | null;
  longestStreak: number;
  doneCount: number;
  /** Titles of badges first earned this month. */
  badgesThisMonth: string[];
};

/** Everything the monthly story shows, from the current month so far. */
export function wrappedData(tasks: Task[], today: string): Wrapped {
  const s = periodSummary(tasks, 'month', today);
  const top = s.byTag.find((r) => r.cur > 0) ?? null;
  const monthStart = periodRange('month', today).start;
  const before = tasks.map((t) => ({ ...t, doneDates: t.doneDates.filter((d) => d < monthStart) }));
  const had = new Set(unlocked(before, addDays(monthStart, -1)));
  return {
    hasData: s.doneCount > 0,
    monthLabel: `Tháng ${Number(today.slice(5, 7))}`,
    totalMinutes: s.byTag.reduce((m, r) => m + r.cur, 0),
    topTag: top && { tag: top.tag, minutes: top.cur, pct: top.pct },
    bestDay: s.bestDay,
    longestStreak: s.longestStreak,
    doneCount: s.doneCount,
    badgesThisMonth: unlocked(tasks, today).filter((id) => !had.has(id)).map((id) => BADGES.find((b) => b.id === id)!.title),
  };
}
