// Trip dates, the (optionally simulated) clock and the trip phase that decides which screen opens.
import type { Sim, Trip } from '@/data/types';

const WD = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const DAY = 86_400_000;

export const parseDate = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
export const toISO = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const ddmm = (d: Date) => `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
export const weekday = (d: Date) => WD[d.getDay()];

/** "T7 · 12/12" for day n (1-based) of a trip */
export const dayLabel = (trip: Pick<Trip, 'start'>, n: number) => { const d = addDays(parseDate(trip.start), n - 1); return `${weekday(d)} · ${ddmm(d)}`; };
export const rangeLabel = (trip: Pick<Trip, 'start' | 'days'>) => {
  const a = parseDate(trip.start), b = addDays(a, trip.days - 1);
  return a.getMonth() === b.getMonth() ? `${String(a.getDate()).padStart(2, '0')}–${ddmm(b)}` : `${ddmm(a)}–${ddmm(b)}`;
};
export const lengthLabel = (days: number) => (days === 1 ? '1 ngày' : `${days} ngày ${days - 1} đêm`);

export interface Clock { date: Date; minute: number }

/** The real clock, unless the demo clock is set for this trip. */
export function clockFor(trip: Trip, sim: Sim, real = new Date()): Clock {
  if (sim && sim.tripId === trip.id) {
    if ('after' in sim) return { date: addDays(parseDate(trip.start), trip.days + 1), minute: 600 };
    return { date: addDays(parseDate(trip.start), sim.day - 1), minute: sim.minute };
  }
  return { date: new Date(real.getFullYear(), real.getMonth(), real.getDate()), minute: real.getHours() * 60 + real.getMinutes() };
}

export type Phase = { kind: 'before'; daysLeft: number } | { kind: 'during'; day: number; minute: number } | { kind: 'after' };

export function phaseOf(trip: Trip, clock: Clock): Phase {
  const diff = Math.round((clock.date.getTime() - parseDate(trip.start).getTime()) / DAY);
  if (diff < 0) return { kind: 'before', daysLeft: -diff };
  if (diff >= trip.days) return { kind: 'after' };
  return { kind: 'during', day: diff + 1, minute: clock.minute };
}

/** Next `count` Saturdays from a date (used as start-date choices when creating a trip). */
export function nextSaturdays(from: Date, count: number): Date[] {
  const first = addDays(from, ((6 - from.getDay() + 7) % 7) || 7);
  return Array.from({ length: count }, (_, i) => addDays(first, i * 7));
}
