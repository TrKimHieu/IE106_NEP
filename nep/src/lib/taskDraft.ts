import type { Task } from '../store/types';

export type TaskDraft = Pick<Task, 'title' | 'icon' | 'color' | 'tag' | 'date' | 'start' | 'duration' | 'repeat' | 'days' | 'notes' | 'subtasks' | 'remindBefore'>;

export function createTaskDraft(existing: TaskDraft | undefined, accent: string, defaultDate?: string): TaskDraft {
  const now = new Date();
  const today = defaultDate ?? `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  return existing ? {
    title: existing.title, icon: existing.icon, color: existing.color,
    date: existing.date, start: existing.start, duration: existing.duration,
    repeat: existing.repeat, ...(existing.days ? { days: [...existing.days] } : {}),
    notes: existing.notes, subtasks: existing.subtasks.map((s) => ({ ...s })),
    ...(existing.remindBefore !== undefined ? { remindBefore: existing.remindBefore } : {}),
  } : {
    title: '', icon: 'at', color: accent, date: today, start: null,
    duration: 0, repeat: 'none', notes: '', subtasks: [],
  };
}

export function validateTaskDraft(draft: TaskDraft): { value?: TaskDraft; error?: string; subtaskIndex?: number } {
  if (!draft.title.trim()) return { error: 'Nhập tên việc trước khi lưu.' };
  if (draft.start !== null && (!Number.isInteger(draft.start) || draft.start < 0 || draft.start > 1439)) {
    return { error: 'Chọn ngày và giờ bắt đầu hợp lệ.' };
  }
  const subtaskIndex = draft.subtasks.findIndex((s) => !s.title.trim() && !!s.notes?.trim());
  if (subtaskIndex >= 0) return { error: 'Thêm tên cho việc con có ghi chú.', subtaskIndex };
  return { value: {
    ...draft, title: draft.title.trim(),
    start: draft.date === null ? null : draft.start,
    repeat: draft.date === null ? 'none' : draft.repeat,
    days: draft.date === null ? undefined : draft.days,
    subtasks: draft.subtasks.filter((s) => s.title.trim()).map((s) => ({ ...s, title: s.title.trim() })),
  } };
}

/** Strict HH:mm. Invalid or partial text remains in the field, never wraps to another day. */
export function parseClock(text: string): number | null {
  if (!/^\d{2}:\d{2}$/.test(text)) return null;
  const [h, m] = text.split(':').map(Number);
  return h < 24 && m < 60 ? h * 60 + m : null;
}

export function parseDuration(hours: string, minutes: string): number | null {
  if (!/^\d+$/.test(hours) || !/^\d+$/.test(minutes)) return null;
  const h = Number(hours), m = Number(minutes), total = h * 60 + m;
  return m < 60 && total > 0 && total <= 720 ? total : null;
}

export function suggestedStart(date: string, today: string, now: number): number {
  return date === today ? Math.min(1439, Math.ceil(now / 5) * 5) : 540;
}
