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

/** The last `n` days before `today` (1 = yesterday) that `keep` accepts. */
function pastDays(today: string, n: number, keep: (daysAgo: number) => boolean): string[] {
  return Array.from({ length: n }, (_, k) => k + 1).filter(keep).map((k) => addDays(today, -k));
}

export const DEFAULT_TAGS = ['Học', 'Tập luyện', 'Công việc', 'Cá nhân', 'Nghỉ ngơi'];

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
  tags: DEFAULT_TAGS,
  session: null,
  quickTasks: [
    { title: 'Trả lời email', tag: 'Công việc', icon: 'at', duration: 15, color: PALETTE[0] },
    { title: 'Xem phim', tag: 'Nghỉ ngơi', icon: 'tv', duration: 90, color: PALETTE[7] },
    { title: 'Gặp bạn bè', tag: 'Cá nhân', icon: 'people', duration: 60, color: PALETTE[5] },
    { title: 'Chạy bộ', tag: 'Tập luyện', icon: 'run', duration: 45, color: PALETTE[3] },
  ],
};

/** Demo data, always relative to today so the timeline never looks stale. */
export function seedState(settings: Settings = DEFAULT_SETTINGS): State {
  const t = todayKey();
  const tasks: Task[] = [
    task({ title: 'Thức dậy', tag: 'Nghỉ ngơi', icon: 'alarm', color: amber, date: ANCHOR_DATE, start: settings.wake, duration: 0, repeat: 'daily', kind: 'wake' }),
    task({ title: 'Đi ngủ', tag: 'Nghỉ ngơi', icon: 'moon', color: indigo, date: ANCHOR_DATE, start: settings.sleep, duration: 0, repeat: 'daily', kind: 'sleep' }),
    task({ title: 'Cà phê & lên kế hoạch', tag: 'Cá nhân', icon: 'coffee', color: violet, date: t, start: settings.wake + 30, duration: 15 }),
    task({
      title: 'Học IE106', tag: 'Học',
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
    task({ title: 'Ăn trưa', tag: 'Cá nhân', icon: 'food', color: amber, date: t, start: 12 * 60, duration: 45 }),
    task({
      title: 'Họp nhóm đồ án', tag: 'Học',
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
    task({ title: 'Chạy bộ', tag: 'Tập luyện', icon: 'run', color: green, date: t, start: 17 * 60 + 30, duration: 45 }),
    task({ title: 'Xem phim', tag: 'Nghỉ ngơi', icon: 'tv', color: indigo, date: t, start: 20 * 60, duration: 90 }),

    task({ title: 'Nộp báo cáo tuần', tag: 'Công việc', icon: 'at', color: tomato, date: addDays(t, 1), start: 10 * 60, duration: 30 }),
    task({ title: 'Tập gym', tag: 'Tập luyện', icon: 'gym', color: green, date: addDays(t, 1), start: 18 * 60, duration: 60 }),
    task({ title: 'Sinh nhật Lan', tag: 'Cá nhân', icon: 'cake', color: amber, date: addDays(t, 3), start: 19 * 60, duration: 120 }),
    task({ title: 'Dọn phòng', tag: 'Cá nhân', icon: 'clean', color: slate, date: addDays(t, -1), start: 16 * 60, duration: 30, doneDates: [addDays(t, -1)] }),

    task({ title: 'Mua sữa', tag: 'Cá nhân', icon: 'cart', color: rose, duration: 15 }),
    task({ title: 'Gọi điện cho mẹ', tag: 'Cá nhân', icon: 'phone', color: green, duration: 10 }),
    task({ title: 'Đọc sách “Atomic Habits”', tag: 'Học', icon: 'book', color: violet, duration: 30 }),

    // History so Tổng quan has something to compare: more English this week, fewer gym sessions.
    task({ title: 'Học tiếng Anh', tag: 'Học', icon: 'school', color: teal, date: addDays(t, -34), start: 21 * 60, duration: 30, repeat: 'daily',
      doneDates: pastDays(t, 34, (i) => (i <= 7 ? i !== 3 : i % 3 !== 0)) }),
    task({ title: 'Tập gym buổi sáng', tag: 'Tập luyện', icon: 'gym', color: green, date: addDays(t, -34), start: 6 * 60 + 15, duration: 45, repeat: 'daily', days: [0, 2, 4],
      doneDates: pastDays(t, 34, (i) => (i <= 7 ? i % 4 === 0 : true)) }),
  ];
  return { tasks, settings };
}
