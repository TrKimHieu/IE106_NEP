import { DEFAULT_ACCENT, PALETTE } from '@/lib/palette';
import { addDays, nowMinutes, todayKey, weekdayIndex } from '@/lib/time';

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

/** A starter week with everyday commitments and short gaps for trying scheduling. */
export function seedState(settings: Settings = DEFAULT_SETTINGS): State {
  const today = todayKey();
  const yesterday = addDays(today, -1);
  const historyStart = addDays(today, -34);
  const now = nowMinutes();
  const weekdays = [0, 1, 2, 3, 4];
  const weekend = [5, 6];

  function routine(entry: Pick<Task, 'title' | 'icon' | 'color' | 'duration' | 'tag' | 'days'> & { start: number }, completeToday = false): Task {
    const occurs = (date: string) => !entry.days || entry.days.includes(weekdayIndex(date));
    const doneDates = pastDays(today, 34, (i) =>
      i % 11 !== 3 && (i + entry.start / 5) % 5 !== 0 && occurs(addDays(today, -i)));
    if (completeToday && entry.start + entry.duration <= now && occurs(today)) {
      doneDates.push(today);
    }
    return task({ ...entry, date: historyStart, repeat: 'daily', doneDates });
  }

  return {
    settings,
    tasks: [
      task({ title: 'Thức dậy', tag: 'Nghỉ ngơi', icon: 'alarm', color: amber, date: ANCHOR_DATE, start: settings.wake, duration: 0, repeat: 'daily', kind: 'wake' }),
      task({ title: 'Đi ngủ', tag: 'Nghỉ ngơi', icon: 'moon', color: indigo, date: ANCHOR_DATE, start: settings.sleep, duration: 0, repeat: 'daily', kind: 'sleep' }),

      routine({ title: 'Ăn sáng và chuẩn bị đi làm', tag: 'Cá nhân', icon: 'coffee', color: amber, days: weekdays, start: 7 * 60 + 10, duration: 50 }, true),
      routine({ title: 'Đi làm', tag: 'Công việc', icon: 'car', color: slate, days: weekdays, start: 8 * 60, duration: 50 }, true),
      routine({ title: 'Làm việc buổi sáng', tag: 'Công việc', icon: 'laptop', color: blue, days: weekdays, start: 9 * 60, duration: 180 }, true),
      routine({ title: 'Làm việc buổi chiều', tag: 'Công việc', icon: 'laptop', color: blue, days: weekdays, start: 13 * 60, duration: 240 }),
      routine({ title: 'Đi về nhà', tag: 'Cá nhân', icon: 'car', color: slate, days: weekdays, start: 17 * 60, duration: 45 }),

      routine({ title: 'Ăn sáng thong thả', tag: 'Cá nhân', icon: 'coffee', color: amber, days: weekend, start: 7 * 60 + 30, duration: 60 }, true),
      routine({ title: 'Đi chợ và dọn nhà', tag: 'Cá nhân', icon: 'clean', color: teal, days: weekend, start: 8 * 60 + 45, duration: 195 }, true),
      routine({ title: 'Dành thời gian cho gia đình', tag: 'Cá nhân', icon: 'people', color: violet, days: weekend, start: 13 * 60 + 10, duration: 260 }),

      routine({ title: 'Ăn trưa và nghỉ', tag: 'Nghỉ ngơi', icon: 'food', color: amber, start: 12 * 60, duration: 55 }, true),
      routine({ title: 'Đi bộ hoặc tập thể dục', tag: 'Tập luyện', icon: 'run', color: green, start: 18 * 60 + 30, duration: 30 }),
      routine({ title: 'Nấu và ăn tối', tag: 'Cá nhân', icon: 'food', color: tomato, start: 19 * 60, duration: 60 }),
      routine({ title: 'Nghỉ ngơi sau bữa tối', tag: 'Nghỉ ngơi', icon: 'tv', color: indigo, start: 20 * 60 + 15, duration: 45 }),
      routine({ title: 'Học tiếng Anh', tag: 'Học', icon: 'school', color: teal, start: 21 * 60, duration: 30 }),
      routine({ title: 'Chuẩn bị cho ngày mai', tag: 'Cá nhân', icon: 'checklist', color: violet, start: 21 * 60 + 45, duration: 35 }),

      task({ title: 'Thanh toán hóa đơn điện', tag: 'Cá nhân', icon: 'notes', color: tomato, date: yesterday, start: 20 * 60, duration: 10 }),
      task({ title: 'Gọi điện cho mẹ', tag: 'Cá nhân', icon: 'phone', color: green, date: today, duration: 10 }),
      task({
        title: 'Chuẩn bị bữa trưa mang theo', tag: 'Cá nhân', icon: 'food', color: amber,
        date: addDays(today, 1), start: 20 * 60, duration: 15,
        subtasks: [
          { id: uid(), title: 'Chuẩn bị hộp đựng', done: false },
          { id: uid(), title: 'Chia sẵn phần ăn', done: false },
        ],
      }),
      task({ title: 'Mua thêm kem đánh răng', tag: 'Cá nhân', icon: 'cart', color: rose, duration: 10 }),
      task({ title: 'Đọc một chương sách', tag: 'Nghỉ ngơi', icon: 'book', color: violet, duration: 15 }),
    ],
  };
}
