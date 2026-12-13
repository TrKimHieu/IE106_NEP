// Dates are stored as local 'YYYY-MM-DD' keys, times as minutes since midnight.

export const DAY = 24 * 60;

export function dateKey(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export function parseKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function todayKey(): string {
  return dateKey(new Date());
}

export function addDays(key: string, n: number): string {
  const d = parseKey(key);
  d.setDate(d.getDate() + n);
  return dateKey(d);
}

/** Monday of the week containing `key`. */
export function weekStart(key: string): string {
  const d = parseKey(key);
  const dow = (d.getDay() + 6) % 7; // Mon = 0
  d.setDate(d.getDate() - dow);
  return dateKey(d);
}

export function nowMinutes(): number {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
}

export function fmtTime(min: number): string {
  const m = ((min % DAY) + DAY) % DAY;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

/** Short duration: 15p, 1g, 1g 30p. */
export function fmtDur(min: number): string {
  if (min < 60) return `${min}p`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h}g ${m}p` : `${h}g`;
}

export function fmtRange(start: number, duration: number): string {
  if (duration <= 0) return fmtTime(start);
  return `${fmtTime(start)} - ${endLabel(start, duration)}`;
}

export function endLabel(start: number, duration: number): string {
  return `${fmtTime(start + duration)}${start + duration >= DAY ? ' ngày hôm sau' : ''}`;
}

export function durationLabel(minutes: number): string {
  if (!minutes) return 'Không đặt';
  const h = Math.floor(minutes / 60), m = minutes % 60;
  return [h ? `${h} giờ` : '', m ? `${m} phút` : ''].filter(Boolean).join(' ');
}

/** Only estimated durations contribute; an empty estimate is not a zero-length day. */
export function durationSummary(items: { duration: number; start?: number | null }[]): string {
  const total = items.reduce((sum, item) => sum + item.duration, 0);
  // One word everywhere (Tổng quan and Lịch trình): "dự kiến".
  return total ? `${fmtDur(total)} dự kiến` : '';
}

/** Moving the start must not silently force a task's end back into the same day. */
export function moveStartMinute(start: number, deltaMinutes: number): number {
  'worklet';
  return Math.max(0, Math.min(DAY - 1, start + Math.round(deltaMinutes / 5) * 5));
}

export const WEEKDAYS_SHORT = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
export const WEEKDAYS_LONG = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ Nhật'];

export function weekdayIndex(key: string): number {
  return (parseKey(key).getDay() + 6) % 7;
}

export function fmtDate(key: string): string {
  const d = parseKey(key);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
}

/** Day as used mid-sentence: "hôm nay", "ngày mai", "ngày mốt", "hôm qua", else "ngày 12/2" (with the year when it is not this one). */
export function dayPhrase(key: string, today = todayKey()): string {
  if (key === today) return 'hôm nay';
  if (key === addDays(today, 1)) return 'ngày mai';
  if (key === addDays(today, 2)) return 'ngày mốt';
  if (key === addDays(today, -1)) return 'hôm qua';
  const d = parseKey(key);
  const year = d.getFullYear() === parseKey(today).getFullYear() ? '' : `/${d.getFullYear()}`;
  return `ngày ${d.getDate()}/${d.getMonth() + 1}${year}`;
}

export function fmtDateLong(key: string): string {
  const t = todayKey();
  if (key === t) return 'Hôm nay';
  if (key === addDays(t, 1)) return 'Ngày mai';
  if (key === addDays(t, -1)) return 'Hôm qua';
  return `${WEEKDAYS_LONG[weekdayIndex(key)]}, ${fmtDate(key)}`;
}

/** Round up to the next 5-minute slot. */
export function nextSlot(min: number): number {
  return Math.min(DAY - 5, Math.ceil(min / 5) * 5);
}

/** Same day of the month `n` months later, clamped to the month's last day (31/1 + 1 → 28/2). */
export function addMonths(key: string, n: number): string {
  const d = parseKey(key);
  const target = new Date(d.getFullYear(), d.getMonth() + n, 1);
  const last = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(d.getDate(), last));
  return dateKey(target);
}

/** Week span starting on `monday`: 20-26/10, or 27/10 - 2/11 across months. */
export function fmtWeekRange(monday: string): string {
  const a = parseKey(monday);
  const b = parseKey(addDays(monday, 6));
  return a.getMonth() === b.getMonth()
    ? `${a.getDate()} - ${b.getDate()}/${b.getMonth() + 1}`
    : `${a.getDate()}/${a.getMonth() + 1} - ${b.getDate()}/${b.getMonth() + 1}`;
}

/** "Hằng ngày", or the picked weekdays for a custom repeat: "T2, T4, T6". */
export function repeatLabel(t: { repeat: 'none' | 'daily'; days?: number[] }): string {
  if (t.repeat !== 'daily') return 'Một lần';
  if (!t.days?.length || t.days.length === 7) return 'Hằng ngày';
  return [...t.days].sort().map((d) => WEEKDAYS_SHORT[d]).join(', ');
}
