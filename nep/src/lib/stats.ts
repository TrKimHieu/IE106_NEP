import type { Task } from '../store/types';
import { streakHistory } from './streak';
import { occursOn } from './taskSchedule';
import { addDays, addMonths, todayKey, weekStart } from './time';

export type Period = 'week' | 'month';
export type Range = { start: string; end: string };

export function periodRange(period: Period, anchor: string): Range {
  if (period === 'week') {
    const start = weekStart(anchor);
    return { start, end: addDays(start, 6) };
  }
  const start = `${anchor.slice(0, 8)}01`;
  return { start, end: addDays(addMonths(start, 1), -1) };
}

export function previousRange(period: Period, anchor: string): Range {
  const { start } = periodRange(period, anchor);
  return periodRange(period, period === 'week' ? addDays(start, -7) : addMonths(start, -1));
}

function days({ start, end }: Range): string[] {
  const out: string[] = [];
  for (let d = start; d <= end; d = addDays(d, 1)) out.push(d);
  return out;
}

const doneThatDay = (t: Task, d: string) => occursOn(t, d) && t.doneDates.includes(d);

export function minutesByTag(tasks: Task[], range: Range): Record<string, number> {
  const out: Record<string, number> = {};
  for (const d of days(range)) {
    for (const t of tasks) {
      if (t.kind || !t.tag || !doneThatDay(t, d)) continue;
      out[t.tag] = (out[t.tag] ?? 0) + t.duration;
    }
  }
  return out;
}

export function compare(cur: number, prev: number): { delta: number; pct: number | null } {
  return { delta: cur - prev, pct: prev === 0 ? null : Math.round(((cur - prev) / prev) * 100) };
}

export type PeriodSummary = {
  byTag: { tag: string; cur: number; prev: number; pct: number | null }[];
  doneCount: number;
  doneRate: number;
  bestDay: string | null;
  longestStreak: number;
  insight: string;
};

/** `today` cuts the streak history so future days are never missed days and past periods match the flame. */
export function periodSummary(tasks: Task[], period: Period, anchor: string, today: string = todayKey()): PeriodSummary {
  const range = periodRange(period, anchor);
  const cur = minutesByTag(tasks, range);
  const prev = minutesByTag(tasks, previousRange(period, anchor));
  const byTag = [...new Set([...Object.keys(cur), ...Object.keys(prev)])]
    .map((tag) => ({ tag, cur: cur[tag] ?? 0, prev: prev[tag] ?? 0, pct: compare(cur[tag] ?? 0, prev[tag] ?? 0).pct }))
    .sort((a, b) => b.cur - a.cur);

  const real = tasks.filter((t) => !t.kind);
  let doneCount = 0, scheduled = 0, best = 0, run = 0, longestStreak = 0;
  let bestDay: string | null = null;
  const { status } = streakHistory(tasks, today);
  for (const d of days(range)) {
    const n = real.filter((t) => doneThatDay(t, d)).length;
    scheduled += real.filter((t) => occursOn(t, d)).length;
    doneCount += n;
    if (n > best) { best = n; bestDay = d; }
    run = status[d] ? run + 1 : 0;
    longestStreak = Math.max(longestStreak, run);
  }

  return { byTag, doneCount, doneRate: scheduled ? Math.round((doneCount / scheduled) * 100) : 0, bestDay, longestStreak, insight: insight(byTag) };
}

function insight(byTag: PeriodSummary['byTag']): string {
  const top = [...byTag].sort((a, b) => Math.abs(b.cur - b.prev) - Math.abs(a.cur - a.prev))[0];
  if (!top || (top.cur === 0 && top.prev === 0)) return 'Hoàn thành vài việc để xem so sánh.';
  const tag = top.tag;
  if (top.pct === null) return `Bạn bắt đầu ${tag} trong kỳ này.`;
  if (top.pct === 0) return `Thời gian ${tag} giữ nguyên so với kỳ trước.`;
  return `Kỳ này bạn ${tag} ${top.pct > 0 ? 'nhiều' : 'ít'} hơn ${Math.abs(top.pct)}% so với kỳ trước.`;
}
