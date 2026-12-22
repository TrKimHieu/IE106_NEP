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

  return { byTag, doneCount, doneRate: scheduled ? Math.round((doneCount / scheduled) * 100) : 0, bestDay, longestStreak, insight: insight(byTag, period) };
}

/** The period by name: "tuần này" reads at once, "kỳ này" does not. */
export const PERIOD_WORD: Record<Period, string> = { week: 'tuần', month: 'tháng' };

function insight(byTag: PeriodSummary['byTag'], period: Period): string {
  const word = PERIOD_WORD[period];
  const top = [...byTag].sort((a, b) => Math.abs(b.cur - b.prev) - Math.abs(a.cur - a.prev))[0];
  if (!top || (top.cur === 0 && top.prev === 0)) return 'Hoàn thành vài việc để xem so sánh.';
  const tag = top.tag;
  if (top.pct === null) return `Bạn bắt đầu có việc "${tag}" trong ${word} này.`;
  if (top.pct === 0) return `Thời gian cho "${tag}" giữ nguyên so với ${word} trước.`;
  return `${word === 'tuần' ? 'Tuần' : 'Tháng'} này, thời gian cho "${tag}" ${top.pct > 0 ? 'nhiều' : 'ít'} hơn ${Math.abs(top.pct)}% so với ${word} trước.`;
}

export type PeriodMetrics = {
  /** Done / scheduled real tasks, in %, over the days counted. */
  rate: number;
  /** Days with at least one done task, out of `days`. */
  activeDays: number;
  days: number;
  /** Minutes of done tasks. */
  minutes: number;
  /** Done count per slot: weekdays for a week, weeks (from day 1) for a month. */
  slots: number[];
};

/**
 * One period's numbers for the detailed comparison. The running period only counts
 * days up to `today`, so a Tuesday is not compared against a full week.
 */
export function periodMetrics(tasks: Task[], period: Period, range: Range, today: string): PeriodMetrics {
  const real = tasks.filter((t) => !t.kind);
  const slots = Array<number>(period === 'week' ? 7 : 5).fill(0);
  let done = 0, scheduled = 0, activeDays = 0, minutes = 0, n = 0;
  days(range).forEach((d, i) => {
    if (d > today) return;
    n++;
    const doneHere = real.filter((t) => doneThatDay(t, d));
    scheduled += real.filter((t) => occursOn(t, d)).length;
    done += doneHere.length;
    minutes += doneHere.reduce((s, t) => s + t.duration, 0);
    if (doneHere.length) activeDays++;
    slots[period === 'week' ? i : Math.min(4, Math.floor(i / 7))] += doneHere.length;
  });
  return { rate: scheduled ? Math.round((done / scheduled) * 100) : 0, activeDays, days: n, minutes, slots };
}

/** Change on the three things that matter, and one verdict so nobody has to compare day by day. */
export function improvement(cur: PeriodMetrics, prev: PeriodMetrics, period: Period): { rate: number; steady: number; minutes: number; verdict: string } {
  const steadyPct = (m: PeriodMetrics) => (m.days ? Math.round((m.activeDays / m.days) * 100) : 0);
  const last = `${PERIOD_WORD[period]} trước`;
  const rate = cur.rate - prev.rate;
  const steady = steadyPct(cur) - steadyPct(prev);
  const minutes = cur.minutes - prev.minutes;
  if (!prev.days || (prev.minutes === 0 && prev.rate === 0)) return { rate, steady, minutes, verdict: `Chưa có dữ liệu ${last} để so sánh. Cứ giữ nhịp này nhé.` };
  // Each axis votes up, down or flat; small moves (<5 points, <10%) count as flat.
  const votes = [Math.sign(Math.abs(rate) < 5 ? 0 : rate), Math.sign(Math.abs(steady) < 5 ? 0 : steady), Math.sign(Math.abs(minutes) < prev.minutes * 0.1 ? 0 : minutes)];
  const score = votes.reduce((a, b) => a + b, 0);
  const verdict = score >= 2 ? `Cải thiện rõ so với ${last}.`
    : score === 1 ? `Có tiến bộ nhẹ so với ${last}.`
    : score === 0 ? `Giữ ngang ${last}.`
    : score === -1 ? `Hơi chững lại so với ${last}.`
    : `Giảm so với ${last}, thử bắt đầu lại từ việc nhỏ.`;
  return { rate, steady, minutes, verdict };
}

/** Share of done time per tag, every tag listed (0% too), with a one-line remark. */
export function timeShare(tasks: Task[], range: Range, tags: string[]): { rows: { tag: string; minutes: number; pct: number }[]; remark: string } {
  const by = minutesByTag(tasks, range);
  const all = [...new Set([...tags, ...Object.keys(by)])];
  const total = all.reduce((s, tag) => s + (by[tag] ?? 0), 0);
  const rows = all.map((tag) => ({ tag, minutes: by[tag] ?? 0, pct: total ? Math.round(((by[tag] ?? 0) / total) * 100) : 0 })).sort((a, b) => b.minutes - a.minutes);
  const empty = rows.filter((r) => r.minutes === 0).map((r) => r.tag);
  const remark = !total ? 'Chưa có thời gian nào được ghi nhận.'
    : rows[0].pct >= 60 ? `${rows[0].tag} chiếm ${rows[0].pct}% thời gian. Cân nhắc chia bớt cho mảng khác để cân bằng hơn.`
    : empty.length ? `Chưa dành thời gian cho ${empty.slice(0, 2).join(', ')}${empty.length > 2 ? '…' : ''}.`
    : 'Thời gian đang khá cân bằng giữa các mảng.';
  return { rows, remark };
}
