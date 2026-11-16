import { DEFAULT_ACCENT, PALETTE } from '@/lib/palette';
import { addDays, todayKey } from '@/lib/time';

import type { Settings, State, Task } from './types';

export function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

/** Recurring anchors start far in the past so they show on every day of the week strip. */
const ANCHOR_DATE = '2000-01-01';

const [tomato, amber, green, teal, blue, indigo, violet, rose, slate] = PALETTE;

function task(p: Partial<Task> & Pick<Task, 'title' | 'icon'>): Task {
  return {
    id: uid(),
    color: blue,
    date: null,
    start: null,
    duration: 15,
    repeat: 'none',
    doneDates: [],
    notes: '',
    subtasks: [],
    ...p,
  };
}

export const DEFAULT_SETTINGS: Settings = {
  onboarded: false,
  accent: DEFAULT_ACCENT,
  layout: 'full',
  wake: 7 * 60,
  sleep: 22 * 60 + 30,
  notifications: false,
  name: 'Bạn',
  avatar: null,
  theme: 'system',
  quickTasks: [
    { title: 'Trả lời email', icon: 'at', duration: 15, color: PALETTE[0] },
    { title: 'Xem phim', icon: 'tv', duration: 90, color: PALETTE[7] },
    { title: 'Gặp bạn bè', icon: 'people', duration: 60, color: PALETTE[5] },
    { title: 'Chạy bộ', icon: 'run', duration: 45, color: PALETTE[3] },
  ],
};

/** Demo data, always relative to today so the timeline never looks stale. */
export function seedState(settings: Settings = DEFAULT_SETTINGS): State {
  const t = todayKey();
  const tasks: Task[] = [
    task({ title: 'Thức dậy', icon: 'alarm', color: amber, date: ANCHOR_DATE, start: settings.wake, duration: 0, repeat: 'daily', kind: 'wake' }),
    task({ title: 'Đi ngủ', icon: 'moon', color: indigo, date: ANCHOR_DATE, start: settings.sleep, duration: 0, repeat: 'daily', kind: 'sleep' }),
    task({ title: 'Cà phê & lên kế hoạch', icon: 'coffee', color: violet, date: t, start: settings.wake + 30, duration: 15 }),
    task({
      title: 'Học IE106',
      icon: 'book',
      color: blue,
      date: t,
      start: 9 * 60,
      duration: 90,
      notes: 'Ôn chương 4 và làm bài tập nhóm.',
      subtasks: [
        { id: uid(), title: 'Đọc slide chương 4', done: true },
        { id: uid(), title: 'Làm bài tập 4.1 đến 4.3', done: false },
        { id: uid(), title: 'Gửi câu hỏi cho giảng viên', done: false },
      ],
    }),
    task({ title: 'Ăn trưa', icon: 'food', color: amber, date: t, start: 12 * 60, duration: 45 }),
    task({
      title: 'Họp nhóm đồ án',
      icon: 'people',
      color: teal,
      date: t,
      start: 14 * 60,
      duration: 60,
      notes: 'Link họp: meet.example.com/ie106',
      subtasks: [
        { id: uid(), title: 'Chốt giao diện prototype', done: false },
        { id: uid(), title: 'Phân công quay video demo', done: false },
      ],
    }),
    task({ title: 'Chạy bộ', icon: 'run', color: green, date: t, start: 17 * 60 + 30, duration: 45 }),
    task({ title: 'Xem phim', icon: 'tv', color: indigo, date: t, start: 20 * 60, duration: 90 }),

    task({ title: 'Nộp báo cáo tuần', icon: 'at', color: tomato, date: addDays(t, 1), start: 10 * 60, duration: 30 }),
    task({ title: 'Tập gym', icon: 'gym', color: green, date: addDays(t, 1), start: 18 * 60, duration: 60 }),
    task({ title: 'Sinh nhật Lan', icon: 'cake', color: amber, date: addDays(t, 3), start: 19 * 60, duration: 120 }),
    task({ title: 'Dọn phòng', icon: 'clean', color: slate, date: addDays(t, -1), start: 16 * 60, duration: 30, doneDates: [addDays(t, -1)] }),

    task({ title: 'Mua sữa', icon: 'cart', color: rose, duration: 15 }),
    task({ title: 'Gọi điện cho mẹ', icon: 'phone', color: green, duration: 10 }),
    task({ title: 'Đọc sách “Atomic Habits”', icon: 'book', color: violet, duration: 30 }),
  ];
  return { tasks, settings };
}
