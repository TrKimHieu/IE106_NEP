import type { Task } from '../store/types';

/** A task belongs to a day independently of whether it already has a start time. */
export function occursOn(task: Task, date: string): boolean {
  if (task.date === null || task.date > date) return false;
  if ((task.until && date > task.until) || task.skipDates?.includes(date)) return false;
  // Date keys are local calendar dates. Noon avoids DST transitions around midnight.
  const weekday = (new Date(`${date}T12:00:00`).getDay() + 6) % 7;
  const onWeekday = task.repeat !== 'daily' || !task.days?.length || task.days.includes(weekday);
  return onWeekday && (task.date === date || task.repeat === 'daily');
}

/** Timed tasks first, then the day's untimed backlog in stable creation order. */
export function dayTasks(tasks: Task[], date: string): Task[] {
  return tasks.filter((task) => occursOn(task, date)).sort((a, b) => (a.start ?? 1440) - (b.start ?? 1440));
}

/** Only tasks with a real time belong on the hour-by-hour timeline. */
export function tasksOn(tasks: Task[], date: string): Task[] {
  return dayTasks(tasks, date).filter((task) => task.start !== null);
}

export function unscheduledOn(tasks: Task[], date: string): Task[] {
  return dayTasks(tasks, date).filter((task) => task.start === null && !task.kind);
}

/** Everything the day's "x/y việc xong" counts, wake and sleep included, since both can be ticked. */
export function countedOn(tasks: Task[], date: string): Task[] {
  return dayTasks(tasks, date);
}

/** Real scheduled tasks completed on `date`, matching stats and streaks (wake/sleep anchors excluded). */
export function doneOn(tasks: Task[], date: string): number {
  return tasks.filter((t) => !t.kind && occursOn(t, date) && t.doneDates.includes(date)).length;
}
