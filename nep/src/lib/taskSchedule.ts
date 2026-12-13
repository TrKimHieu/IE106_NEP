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

/** Tasks that affect progress. The wake and sleep anchors stay on the timeline. */
export function countedOn(tasks: Task[], date: string): Task[] {
  return dayTasks(tasks, date).filter((task) => !task.kind);
}

export function completionProgress(items: Task[], date: string) {
  const total = items.length;
  const done = items.filter((task) => task.doneDates.includes(date)).length;
  return { done, total, ratio: total ? done / total : 0, complete: total > 0 && done === total };
}
