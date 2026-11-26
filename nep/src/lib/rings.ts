import type { Task } from '../store/types';
import { occursOn } from './taskSchedule';
import { addDays, weekStart } from './time';

export type Ring = { start: string; minutes: number; width: number; opacity: number };

const WEEKS = 6;
const MIN_W = 2;
const MAX_W = 10;

const doneOnDay = (tasks: Task[], d: string) => tasks.filter((t) => !t.kind && occursOn(t, d) && t.doneDates.includes(d));

/** Six weekly rings, current week first: thickness = minutes done that week, older weeks fade. */
export function weekRings(tasks: Task[], today: string): { rings: Ring[]; daysDone: number; wilted: boolean; caption: string } {
  const monday = weekStart(today);
  const minutes = Array.from({ length: WEEKS }, (_, i) => {
    const start = addDays(monday, -7 * i);
    let sum = 0;
    for (let k = 0; k < 7; k++) {
      const d = addDays(start, k);
      if (d > today) break;
      sum += doneOnDay(tasks, d).reduce((m, t) => m + t.duration, 0);
    }
    return { start, sum };
  });
  const max = Math.max(...minutes.map((m) => m.sum));
  const rings = minutes.map(({ start, sum }, i) => ({
    start,
    minutes: sum,
    width: max > 0 ? MIN_W + ((MAX_W - MIN_W) * sum) / max : MIN_W,
    opacity: 1 - i * 0.13,
  }));

  let daysDone = 0;
  for (let k = 0; k < 7; k++) {
    const d = addDays(monday, k);
    if (d <= today && doneOnDay(tasks, d).length) daysDone++;
  }
  const wilted = !doneOnDay(tasks, today).length && !doneOnDay(tasks, addDays(today, -1)).length;

  const [cur, prev] = rings;
  const caption = max === 0
    ? 'Mỗi vòng là một tuần. Hoàn thành việc để vòng đầu tiên thành hình.'
    : `Mỗi vòng là một tuần · tuần này ${cur.minutes >= prev.minutes ? 'dày hơn' : 'mỏng hơn'} tuần trước`;
  return { rings, daysDone, wilted, caption };
}
