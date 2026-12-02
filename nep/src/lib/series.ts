import { uid } from '../store/seed';
import type { Task } from '../store/types';
import { addDays } from './time';

/** "Chỉ hôm nay": the series skips `date`, and a one-off copy with the patch takes that day (and its completion). */
export function editOccurrence(task: Task, date: string, patch: Partial<Task>): [Task, Task] {
  const orig: Task = { ...task, skipDates: [...(task.skipDates ?? []), date], doneDates: task.doneDates.filter((d) => d !== date) };
  const one: Task = {
    ...task, ...patch,
    id: uid(), date, repeat: 'none', days: undefined, until: undefined, skipDates: undefined,
    doneDates: task.doneDates.filter((d) => d === date),
  };
  return [orig, one];
}

/** "Từ nay về sau": the series ends the day before `date`; a new series with the patch runs from `date`. */
export function editFuture(task: Task, date: string, patch: Partial<Task>): Task[] {
  if (task.date === null || date <= task.date) return [{ ...task, ...patch }];
  const old: Task = { ...task, until: addDays(date, -1), doneDates: task.doneDates.filter((d) => d < date) };
  const next: Task = { ...task, ...patch, id: uid(), date, doneDates: task.doneDates.filter((d) => d >= date), skipDates: task.skipDates?.filter((d) => d >= date) };
  return [old, next];
}
