import type { IconName } from '../components/Icon';
import type { Task } from '../store/types';
import { packProgress } from './packs';
import { occursOn } from './taskSchedule';
import { addDays } from './time';

export type BadgeState = { done: boolean; have: number; goal: number };
export type Badge = { id: string; title: string; note: string; icon: IconName; check: (tasks: Task[], today: string) => BadgeState };

const real = (tasks: Task[]) => tasks.filter((t) => !t.kind);

/** Completions that count: the task was actually scheduled that day. */
function completions(tasks: Task[]): { task: Task; date: string }[] {
  return real(tasks).flatMap((task) => task.doneDates.filter((d) => occursOn(task, d)).map((date) => ({ task, date })));
}

function longestRun(tasks: Task[]): number {
  const days = [...new Set(completions(tasks).map((c) => c.date))].sort();
  let best = 0, run = 0;
  days.forEach((d, i) => {
    run = i > 0 && addDays(days[i - 1], 1) === d ? run + 1 : 1;
    best = Math.max(best, run);
  });
  return best;
}

const count = (have: number, goal: number): BadgeState => ({ done: have >= goal, have: Math.min(have, goal), goal });
const flag = (ok: boolean): BadgeState => ({ done: ok, have: ok ? 1 : 0, goal: 1 });
const timed = (tasks: Task[], ok: (start: number) => boolean) => completions(tasks).some((c) => c.task.start !== null && ok(c.task.start));
const packIds = (tasks: Task[]) => [...new Set(tasks.map((t) => t.packId).filter((p): p is string => !!p))];

export const BADGES: Badge[] = [
  { id: 'first', title: 'Khởi đầu', note: 'Hoàn thành việc đầu tiên', icon: 'checkCircle', check: (t) => count(completions(t).length, 1) },
  { id: 'streak3', title: '3 ngày liền', note: 'Giữ chuỗi 3 ngày', icon: 'flame', check: (t) => count(longestRun(t), 3) },
  { id: 'streak7', title: 'Một tuần trọn', note: 'Giữ chuỗi 7 ngày', icon: 'flame', check: (t) => count(longestRun(t), 7) },
  { id: 'streak30', title: 'Nếp đã thành', note: 'Giữ chuỗi 30 ngày', icon: 'star', check: (t) => count(longestRun(t), 30) },
  { id: 'tasks50', title: '50 việc', note: 'Hoàn thành 50 việc', icon: 'checklist', check: (t) => count(completions(t).length, 50) },
  { id: 'tasks200', title: '200 việc', note: 'Hoàn thành 200 việc', icon: 'bolt', check: (t) => count(completions(t).length, 200) },
  { id: 'packJoin', title: 'Bắt đầu một nếp', note: 'Tham gia gói nếp đầu tiên', icon: 'leaf', check: (t) => flag(packIds(t).length > 0) },
  {
    id: 'packDone', title: 'Về đích', note: 'Hoàn thành trọn một gói nếp', icon: 'heart',
    check: (t, today) => flag(packIds(t).some((p) => { const pr = packProgress(t, p, today); return pr.day >= pr.total && pr.pct === 100; })),
  },
  { id: 'owl', title: 'Cú đêm', note: 'Xong một việc sau 22:00', icon: 'moon', check: (t) => flag(timed(t, (s) => s >= 22 * 60)) },
  { id: 'bird', title: 'Chim sớm', note: 'Xong một việc trước 7:00', icon: 'sun', check: (t) => flag(timed(t, (s) => s < 7 * 60)) },
];

export function unlocked(tasks: Task[], today: string): string[] {
  return BADGES.filter((b) => b.check(tasks, today).done).map((b) => b.id);
}
