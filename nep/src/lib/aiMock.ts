import type { IconName } from '../components/Icon';
import { PALETTE } from './palette';
import { freeSlot } from './packs';
import { tasksOn } from './taskSchedule';
import { fmtDate, fmtTime, nextSlot, todayKey } from './time';
import { uid } from '../store/seed';
import type { Task } from '../store/types';

// Mock assistant for the IE106 UI demo: replies are canned per quick prompt, not generated.
// shortcut: no real LLM call, swap mockPlan for an API call if the app ever needs a real assistant.

export type Intent = 'today' | 'inbox' | 'late' | 'study' | 'voice';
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
export const VOICE_SAMPLE = 'Chiều nay xếp giúp mình ôn IE106 1 giờ 30 phút, tập gym 45 phút và đọc sách tối nhé';

export function intentOf(text: string): Intent {
  if (text === VOICE_SAMPLE) return 'voice';
  return PROMPTS.find((p) => p.label === text)?.intent ?? 'today';
}

/** What VOICE_SAMPLE asks for: exactly these three, afternoon first, reading in the evening. */
const VOICE: { canned: number; notBefore: number }[] = [
  { canned: 0, notBefore: 13 * 60 },
  { canned: 1, notBefore: 13 * 60 },
  { canned: 3, notBefore: 19 * 60 },
];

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
/** `late` overrides the late tasks to move (used to push today's late tasks onto another day). */
export function mockPlan(intent: Intent, tasks: Task[], inbox: Task[], date: string, wake: number, sleep: number, now: number, late = intent === 'late' ? lateTasks(tasks, date, now) : []): PlanItem[] {
  const from = earliest(wake, now);
  // Tasks being re-placed must not block their own new slot.
  const moving = new Set([...inbox, ...late].map((t) => t.id));
  const placed: Task[] = [];
  const out: PlanItem[] = [];
  const place = (t: Task, status: PlanStatus, notBefore = 0) => {
    const start = freeSlot([...tasks.filter((x) => !moving.has(x.id)), ...placed], date, t.duration, Math.max(from, notBefore), sleep);
    if (start === null) return;
    const task = { ...t, date, start };
    placed.push(task);
    out.push({ task, status });
  };
  if (intent === 'today') CANNED.forEach((c) => place(fresh(c, date), 'new'));
  if (intent === 'study') CANNED.slice(0, 2).forEach((c) => place(fresh(c, date), 'new'));
  if (intent === 'voice') VOICE.forEach((v) => place(fresh(CANNED[v.canned], date), 'new', v.notBefore));
  if (intent === 'today' || intent === 'inbox') inbox.slice(0, intent === 'inbox' ? 5 : 2).forEach((t) => place({ ...t, duration: t.duration || 30 }, 'inbox'));
  late.forEach((t) => place(t, 'moved'));
  return out.sort((a, b) => a.task.start! - b.task.start!);
}

/** Set one item's start (snapped to 5 minutes, kept inside wake..sleep). Order stays put so the row does not jump. */
export function retime(plan: PlanItem[], id: string, start: number, wake: number, sleep: number): PlanItem[] {
  return plan.map((p) => {
    if (p.task.id !== id) return p;
    const s = Math.min(Math.max(wake, Math.round(start / 5) * 5), sleep - p.task.duration);
    return { ...p, task: { ...p.task, start: s } };
  });
}

/** Ids of plan items that overlap another plan item or a timed task already on `date`. */
export function clashes(plan: PlanItem[], tasks: Task[], date: string): Set<string> {
  const ids = new Set(plan.map((p) => p.task.id));
  const others = tasksOn(tasks, date).filter((t) => !t.kind && !ids.has(t.id));
  const span = (t: Task) => [t.start!, t.start! + Math.max(t.duration, 1)] as const;
  const hit = (a: Task, b: Task) => { const [s1, e1] = span(a); const [s2, e2] = span(b); return s1 < e2 && s2 < e1; };
  return new Set(plan.filter((p) => others.some((o) => hit(p.task, o)) || plan.some((q) => q !== p && hit(p.task, q.task))).map((p) => p.task.id));
}

/** "Hôm nay" or "Ngày 05/12". */
export function dayLabel(date: string): string {
  return date === todayKey() ? 'Hôm nay' : `Ngày ${fmtDate(date).slice(0, 5)}`;
}

const INTRO: Record<Intent, string> = {
  today: 'Xong! Lịch gợi ý của bạn đây',
  voice: 'Mình nghe rồi, xếp đúng 3 việc bạn nói',
  inbox: 'Mình nhặt việc trong Hộp chờ ra xếp giờ',
  late: 'Mấy việc lỡ giờ mình dời sang chỗ trống',
  study: 'Ôn bài trước, tập gym sau cho tỉnh người',
};

const EMPTY: Record<Intent, string> = {
  today: 'kín lịch rồi, không còn chỗ trống nào.',
  voice: 'kín lịch rồi, không còn chỗ trống nào.',
  inbox: 'Hộp chờ đang trống, không có gì để xếp.',
  late: 'không có việc nào trễ. Bạn đang đúng nhịp!',
  study: 'kín lịch rồi, không còn chỗ trống nào.',
};

/** Reply text built from the plan itself, so the order it describes always matches the card. */
export function replyFor(intent: Intent, plan: PlanItem[], date: string, hasLate = false): string {
  if (!plan.length && hasLate) return `${dayLabel(date)} kín lịch rồi, không còn chỗ để dời việc trễ.`;
  if (!plan.length) return intent === 'inbox' ? EMPTY.inbox : `${dayLabel(date)} ${EMPTY[intent]}`;
  const steps = plan.map((p) => `${p.task.title} lúc ${fmtTime(p.task.start!)}`).join(', ');
  return `${INTRO[intent]}: ${steps}. Bỏ tick việc nào không muốn, bấm vào giờ để chỉnh.`;
}

/** Free minutes left on `date` between max(wake, now) and sleep, minus timed tasks in that window. */
export function freeMinutes(tasks: Task[], date: string, wake: number, sleep: number, now: number): number {
  const from = earliest(wake, now);
  const busy = tasksOn(tasks, date)
    .filter((t) => !t.kind)
    .reduce((sum, t) => sum + Math.max(0, Math.min(sleep, t.start! + t.duration) - Math.max(from, t.start!)), 0);
  return Math.max(0, sleep - from - busy);
}
