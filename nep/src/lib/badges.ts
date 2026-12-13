import type { IconName } from '../components/Icon';
import type { Task } from '../store/types';
import { PACKS } from '../content/packs';
import { keptRuns, packProgress, runProgress } from './packs';
import { cameBack, completions, streakHistory } from './streak';

export type BadgeState = { done: boolean; have: number; goal: number };
export type Badge = { id: string; title: string; note: string; icon: IconName; track?: 'streak' | 'tasks'; check: (tasks: Task[], today: string) => BadgeState };
export type BadgeLevel = { badge: Badge; state: BadgeState };
export type BadgeProgress = { current: BadgeLevel; levels: BadgeLevel[] };

const count = (have: number, goal: number): BadgeState => ({ done: have >= goal, have: Math.min(have, goal), goal });
const flag = (ok: boolean): BadgeState => ({ done: ok, have: ok ? 1 : 0, goal: 1 });
const finishedBy = (tasks: Task[], today: string) => completions(tasks).filter((entry) => entry.date <= today);
const timed = (tasks: Task[], today: string, ok: (start: number) => boolean) =>
  finishedBy(tasks, today).some(({ task }) => task.start !== null && ok(task.start));
// Kept runs count too, so restarting or leaving a pack never takes a pack badge away.
const packIds = (tasks: Task[]) => [...new Set(tasks.map((t) => t.packId ?? t.packRun).filter((p): p is string => !!p))];
const keptDone = (tasks: Task[], p: string, today: string) =>
  keptRuns(tasks, p).some((run) => { const r = runProgress(run, today); return r.total === PACKS.find((x) => x.id === p)?.days && r.pct === 100; });

export const BADGES: Badge[] = [
  { id: 'first', title: 'Khởi đầu', note: 'Hoàn thành việc đầu tiên', icon: 'flag', check: (t, today) => count(finishedBy(t, today).length, 1) },
  { id: 'streak3', track: 'streak', title: '3 ngày liền', note: 'Giữ chuỗi 3 ngày', icon: 'flame', check: (t, today) => count(streakHistory(t, today).best, 3) },
  { id: 'streak7', track: 'streak', title: 'Một tuần trọn', note: 'Giữ chuỗi 7 ngày', icon: 'calendar', check: (t, today) => count(streakHistory(t, today).best, 7) },
  { id: 'streak30', track: 'streak', title: 'Nếp đã thành', note: 'Giữ chuỗi 30 ngày', icon: 'medal', check: (t, today) => count(streakHistory(t, today).best, 30) },
  { id: 'tasks50', track: 'tasks', title: '50 việc', note: 'Hoàn thành 50 việc', icon: 'checklist', check: (t, today) => count(finishedBy(t, today).length, 50) },
  { id: 'tasks200', track: 'tasks', title: '200 việc', note: 'Hoàn thành 200 việc', icon: 'trophy', check: (t, today) => count(finishedBy(t, today).length, 200) },
  { id: 'packJoin', title: 'Bắt đầu một nếp', note: 'Tham gia gói nếp đầu tiên', icon: 'leaf', check: (t) => flag(packIds(t).length > 0) },
  {
    id: 'packDone', title: 'Về đích', note: 'Hoàn thành trọn một gói nếp', icon: 'finishFlag',
    check: (t, today) => flag(packIds(t).some((p) => { const pr = packProgress(t, p, today); return (pr.total > 0 && pr.day >= pr.total && pr.pct === 100) || keptDone(t, p, today); })),
  },
  { id: 'owl', title: 'Cú đêm', note: 'Hoàn thành một việc có giờ bắt đầu từ 22:00', icon: 'moon', check: (t, today) => flag(timed(t, today, (s) => s >= 22 * 60)) },
  { id: 'bird', title: 'Chim sớm', note: 'Hoàn thành một việc có giờ bắt đầu trước 7:00', icon: 'sun', check: (t, today) => flag(timed(t, today, (s) => s < 7 * 60)) },
  { id: 'comeback', title: 'Quay lại', note: 'Hoàn thành một việc sau 3 ngày vắng', icon: 'reset', check: (t, today) => flag(cameBack(t, today)) },
];

// The order within a track runs from the first milestone to the highest.
const tracks = new Map<string, Badge[]>();
for (const badge of BADGES) {
  const key = badge.track ?? badge.id;
  const existing = tracks.get(key);
  if (existing) existing.push(badge);
  else tracks.set(key, [badge]);
}

export function badgeProgress(tasks: Task[], today: string): BadgeProgress[] {
  return Array.from(tracks.values(), (badges) => {
    const levels = badges.map((badge) => ({ badge, state: badge.check(tasks, today) }));
    const current = levels.filter(({ state }) => state.done).at(-1) ?? levels[0];
    return { current, levels };
  });
}

/** Summaries mention only the highest eligible milestone from each track. */
export function highestBadges(ids: string[]): Badge[] {
  const eligible = new Set(ids);
  return Array.from(tracks.values()).flatMap((badges) => {
    const highest = badges.filter((badge) => eligible.has(badge.id)).at(-1);
    return highest ? [highest] : [];
  });
}

export function unlocked(tasks: Task[], today: string): string[] {
  return BADGES.filter((b) => b.check(tasks, today).done).map((b) => b.id);
}
