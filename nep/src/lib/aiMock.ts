import type { IconName } from '../components/Icon';
import { PALETTE } from './palette';
import { freeSlot } from './packs';
import { tasksOn } from './taskSchedule';
import { fmtDate, fmtTime, nextSlot, todayKey } from './time';
import { uid } from '../store/seed';
import type { Task } from '../store/types';

// Mock assistant for the IE106 UI demo: replies are canned per quick prompt, not generated.
// shortcut: no real LLM call, swap mockPlan for an API call if the app ever needs a real assistant.

export type Intent = 'today' | 'inbox' | 'late' | 'study';
export type PlanStatus = 'new' | 'inbox' | 'moved';
export type PlanItem = { task: Task; status: PlanStatus };

/** Quick prompts in the chat; free text and voice fall back to 'today'. */
export const PROMPTS: { intent: Intent; icon: IconName; label: string }[] = [
  { intent: 'today', icon: 'sparkles', label: 'Gợi ý hôm nay' },
  { intent: 'inbox', icon: 'inbox', label: 'Xếp Hộp chờ' },
  { intent: 'late', icon: 'alarm', label: 'Sắp việc trễ' },
  { intent: 'study', icon: 'book', label: 'Ôn bài + tập gym' },
];

/** What the fake voice input "hears". */
export const VOICE_SAMPLE = 'Chiều nay xếp giúp mình ôn IE106 1g30p, tập gym 45p và đọc sách tối nhé';

export function intentOf(text: string): Intent {
  return PROMPTS.find((p) => p.label === text)?.intent ?? 'today';
}

const CANNED: { title: string; icon: IconName; duration: number; color: string; tag: string; subtasks?: string[] }[] = [
  { title: 'Ôn IE106', icon: 'book', duration: 90, color: PALETTE[3], tag: 'Học', subtasks: ['Xem lại slide chương 4', 'Làm bài tập nhóm'] },
  { title: 'Tập gym', icon: 'gym', duration: 45, color: PALETTE[0], tag: 'Tập luyện' },
  { title: 'Nghỉ giải lao', icon: 'coffee', duration: 15, color: PALETTE[1], tag: 'Nghỉ ngơi' },
  { title: 'Đọc sách', icon: 'book', duration: 30, color: PALETTE[2], tag: 'Cá nhân' },
];

const fresh = (c: (typeof CANNED)[number], date: string): Task => ({
  id: uid(), title: c.title, icon: c.icon, color: c.color, tag: c.tag, date, start: null, duration: c.duration,
  repeat: 'none', doneDates: [], notes: '', subtasks: (c.subtasks ?? []).map((s) => ({ id: uid(), title: s, done: false })),
});

/** Earliest minute a task may start on `date`: wake, or the next 5-minute slot after now (now = 0 for a future day). */
function earliest(wake: number, now: number): number {
  return Math.max(wake, nextSlot(now));
}

/** One-off timed tasks on `date` that already ended unticked. Repeating ones are left alone: moving one would move the series. */
export function lateTasks(tasks: Task[], date: string, now: number): Task[] {
  return tasksOn(tasks, date).filter((t) => !t.kind && t.repeat === 'none' && !t.doneDates.includes(date) && t.start! + t.duration <= now);
}

/** The plan for `intent`, each task placed in the first free slot on `date`, sorted by start. */
export function mockPlan(intent: Intent, tasks: Task[], inbox: Task[], date: string, wake: number, sleep: number, now: number): PlanItem[] {
  const from = earliest(wake, now);
  const late = intent === 'late' ? lateTasks(tasks, date, now) : [];
  // Tasks being re-placed must not block their own new slot.
  const moving = new Set([...inbox, ...late].map((t) => t.id));
  const placed: Task[] = [];
  const out: PlanItem[] = [];
  const place = (t: Task, status: PlanStatus) => {
    const start = freeSlot([...tasks.filter((x) => !moving.has(x.id)), ...placed], date, t.duration, from, sleep);
    if (start === null) return;
    const task = { ...t, date, start };
    placed.push(task);
    out.push({ task, status });
  };
  if (intent === 'today') CANNED.forEach((c) => place(fresh(c, date), 'new'));
  if (intent === 'study') CANNED.slice(0, 2).forEach((c) => place(fresh(c, date), 'new'));
  if (intent === 'today' || intent === 'inbox') inbox.slice(0, intent === 'inbox' ? 5 : 2).forEach((t) => place({ ...t, duration: t.duration || 30 }, 'inbox'));
  late.forEach((t) => place(t, 'moved'));
  return out.sort((a, b) => a.task.start! - b.task.start!);
}

/** Move one item to the next free 15-minute slot after its current start, wrapping to the earliest. Returns the plan unchanged if nothing fits. */
export function shiftItem(plan: PlanItem[], id: string, tasks: Task[], date: string, wake: number, sleep: number, now: number): PlanItem[] {
  const item = plan.find((p) => p.task.id === id)!;
  const others = [...tasks.filter((t) => !plan.some((p) => p.task.id === t.id)), ...plan.filter((p) => p.task.id !== id).map((p) => p.task)];
  const start = freeSlot(others, date, item.task.duration, item.task.start! + 15, sleep) ?? freeSlot(others, date, item.task.duration, earliest(wake, now), sleep);
  if (start === null) return plan;
  return plan.map((p) => (p.task.id === id ? { ...p, task: { ...p.task, start } } : p)).sort((a, b) => a.task.start! - b.task.start!);
}

/** "Hôm nay" or "Ngày 05/12". */
export function dayLabel(date: string): string {
  return date === todayKey() ? 'Hôm nay' : `Ngày ${fmtDate(date).slice(0, 5)}`;
}

const INTRO: Record<Intent, string> = {
  today: 'Xong! Lịch gợi ý của bạn đây',
  inbox: 'Mình nhặt việc trong Hộp chờ ra xếp giờ',
  late: 'Mấy việc lỡ giờ mình dời sang chỗ trống',
  study: 'Ôn bài trước, tập gym sau cho tỉnh người',
};

const EMPTY: Record<Intent, string> = {
  today: 'kín lịch rồi, không còn chỗ trống nào.',
  inbox: 'Hộp chờ đang trống, không có gì để xếp.',
  late: 'không có việc nào trễ. Bạn đang đúng nhịp!',
  study: 'kín lịch rồi, không còn chỗ trống nào.',
};

/** Reply text built from the plan itself, so the order it describes always matches the card. */
export function replyFor(intent: Intent, plan: PlanItem[], date: string, hasLate = false): string {
  if (!plan.length && hasLate) return `${dayLabel(date)} kín lịch rồi, không còn chỗ để dời việc trễ.`;
  if (!plan.length) return intent === 'inbox' ? EMPTY.inbox : `${dayLabel(date)} ${EMPTY[intent]}`;
  const steps = plan.map((p) => `${p.task.title} lúc ${fmtTime(p.task.start!)}`).join(', ');
  return `${INTRO[intent]}: ${steps}. Bỏ tick việc nào không muốn, bấm vào giờ để dời 15 phút.`;
}

/** Free minutes left on `date` between max(wake, now) and sleep, minus timed tasks in that window. */
export function freeMinutes(tasks: Task[], date: string, wake: number, sleep: number, now: number): number {
  const from = earliest(wake, now);
  const busy = tasksOn(tasks, date)
    .filter((t) => !t.kind)
    .reduce((sum, t) => sum + Math.max(0, Math.min(sleep, t.start! + t.duration) - Math.max(from, t.start!)), 0);
  return Math.max(0, sleep - from - busy);
}
