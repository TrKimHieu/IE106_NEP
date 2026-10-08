// "Lịch trình thông minh": travel time, per-session load, opening hours, auto-rearrange,
// free-slot suggestions and a generated starter plan. Pure functions, unit-tested.
import { PLACES, placesOf } from '@/data/places';
import type { Pace, PlaceCat, Stop } from '@/data/types';

export const LOAD_LIMIT = 0.8;
export const SESSIONS = [
  { key: 'Sáng', from: 450, to: 720 },    // 07:30–12:00
  { key: 'Chiều', from: 840, to: 1080 },  // 14:00–18:00
  { key: 'Tối', from: 1080, to: 1320 },   // 18:00–22:00
] as const;
const DAY_WINDOW: [number, number] = [450, 1320];
const LUNCH: [number, number] = [720, 840];

export interface Travel { km: number; min: number }
export interface StopInfo extends Stop { tin: Travel | null; late: number; closed: boolean }
export interface SessionLoad { key: string; from: number; to: number; load: number }
export interface Analysis { stops: StopInfo[]; loads: SessionLoad[]; travelTotal: number; kmTotal: number }

/** Road distance ≈ straight line × 1.4; motorbike ≈ 30 km/h plus 5 minutes to park. */
export function travel(a: string, b: string): Travel {
  const [la1, lo1] = PLACES[a].ll, [la2, lo2] = PLACES[b].ll;
  const r = (x: number) => (x * Math.PI) / 180;
  const h = Math.sin(r(la2 - la1) / 2) ** 2 + Math.cos(r(la1)) * Math.cos(r(la2)) * Math.sin(r(lo2 - lo1) / 2) ** 2;
  const km = 2 * 6371 * Math.asin(Math.sqrt(h)) * 1.4;
  return { km, min: Math.round(km * 2 + 5) };
}

/** "06:00–22:00" → [360, 1320]; "Cả ngày" → the whole day. */
export function openHours(p: string): [number, number] {
  const m = PLACES[p].hours.match(/(\d{2}):(\d{2})\D+(\d{2}):(\d{2})/);
  return m ? [+m[1] * 60 + +m[2], +m[3] * 60 + +m[4]] : [0, 1440];
}

const overlap = (a: number, b: number, c: number, d: number) => Math.max(0, Math.min(b, d) - Math.max(a, c));

export function analyze(plan: Stop[]): Analysis {
  const stops: StopInfo[] = [...plan].sort((x, y) => x.s - y.s).map(x => {
    const [o, c] = openHours(x.p);
    return { ...x, tin: null, late: 0, closed: x.s < o || x.s + x.d > c };
  });
  stops.forEach((x, i) => {
    if (!i) return;
    const prev = stops[i - 1];
    x.tin = travel(prev.p, x.p);
    x.late = Math.max(0, prev.s + prev.d + x.tin.min - x.s);
  });
  const loads = SESSIONS.map(se => {
    let busy = 0;
    // travel is assumed to happen right before arriving at the next stop
    stops.forEach(x => {
      busy += overlap(x.s, x.s + x.d, se.from, se.to);
      if (x.tin) busy += overlap(x.s - x.tin.min, x.s, se.from, se.to);
    });
    return { key: se.key, from: se.from, to: se.to, load: Math.min(1, busy / (se.to - se.from)) };
  });
  return {
    stops, loads,
    travelTotal: stops.reduce((s, x) => s + (x.tin?.min ?? 0), 0),
    kmTotal: stops.reduce((s, x) => s + (x.tin?.km ?? 0), 0),
  };
}

const ok = (a: Analysis, limit = LOAD_LIMIT) => a.loads.every(l => l.load <= limit) && a.stops.every(s => !s.late && !s.closed);

export interface Fit { s: number; e: number; prev?: Stop; next?: Stop; plan: Stop[] }

/** Every gap where place `p` (lasting `d` min) fits inside `win`, inside its opening hours, without making anyone late. */
export function fits(rest: Stop[], p: string, d: number, win: [number, number]): Fit[] {
  const [open, close] = openHours(p);
  const out: Fit[] = [];
  for (let j = 0; j <= rest.length; j++) {
    const prev = rest[j - 1], next = rest[j];
    let s = Math.max(win[0], open, prev ? prev.s + prev.d + travel(prev.p, p).min : win[0]);
    s = Math.ceil(s / 15) * 15;
    if (s >= LUNCH[0] && s < LUNCH[1]) s = LUNCH[1];
    const e = s + d;
    if (e > win[1] || e > close) continue;
    if (next && e + travel(p, next.p).min > next.s) continue;
    const plan = [...rest.slice(0, j), { p, s, d }, ...rest.slice(j)].map(({ p, s, d }) => ({ p, s, d }));
    out.push({ s, e, prev, next, plan });
  }
  return out;
}

export interface Suggestion { moved: string; from: number; to: number; plan: Stop[]; before: Analysis; after: Analysis; hot: SessionLoad }

/** Move the stop with the longest incoming trip out of the busiest session, if that leaves every session under the limit. */
export function optimize(plan: Stop[]): Suggestion | null {
  const before = analyze(plan);
  const hot = before.loads.filter(l => l.load > LOAD_LIMIT).sort((a, b) => b.load - a.load)[0];
  if (!hot) return null;
  const candidates = before.stops
    .filter((x, i) => i > 0 && x.s >= hot.from && x.s < hot.to)
    .sort((a, b) => (b.tin?.min ?? 0) - (a.tin?.min ?? 0));
  for (const x of candidates) {
    const rest = before.stops.filter(y => y !== x);
    for (const target of before.loads.filter(l => l.key !== hot.key).sort((a, b) => a.load - b.load)) {
      for (const f of fits(rest, x.p, x.d, [target.from, target.to])) {
        const after = analyze(f.plan);
        if (ok(after)) return { moved: x.p, from: x.s, to: f.s, plan: f.plan, before, after, hot };
      }
    }
  }
  return null;
}

export interface Slot extends Fit { maxLoad: number }

/** Up to three free slots for a place on a day, least crowded day first. */
export function slots(plan: Stop[], p: string): Slot[] {
  const rest = analyze(plan).stops;
  return fits(rest, p, PLACES[p].duration, DAY_WINDOW)
    .map(f => ({ ...f, maxLoad: Math.max(...analyze(f.plan).loads.map(l => l.load)) }))
    .sort((a, b) => a.maxLoad - b.maxLoad || a.s - b.s)
    .slice(0, 3);
}

/** Running late: push this stop and every later one back by `delta` minutes (rounded up to 15). */
export function shiftFrom(plan: Stop[], from: string, delta: number): Stop[] {
  const start = plan.find(x => x.p === from)?.s ?? Infinity;
  const step = Math.ceil(delta / 15) * 15;
  return plan.map(x => (x.s >= start ? { ...x, s: x.s + step } : { ...x }));
}

/** Manual reorder: keep the day's time slots, put the places in the new order. */
export function reorder(plan: Stop[], order: string[]): Stop[] {
  const starts = plan.map(x => x.s).sort((a, b) => a - b);
  const byId = Object.fromEntries(plan.map(x => [x.p, x]));
  return order.map((p, i) => ({ p, s: starts[i], d: byId[p].d }));
}

const PACE: Record<Pace, { max: number; limit: number }> = {
  relaxed: { max: 3, limit: 0.6 },
  normal: { max: 4, limit: 0.75 },
  packed: { max: 5, limit: LOAD_LIMIT },
};
const score = (p: string, interests: PlaceCat[]) => (interests.includes(PLACES[p].cat) ? 2 : 0) + parseFloat(PLACES[p].rate.replace(',', '.')) / 5;

/**
 * Starter plan for a new trip: favour the group's interests and good ratings, keep each next stop close
 * to the previous one, never exceed the pace's load limit, respect opening hours, and use each place once.
 */
export function generatePlan(dest: string, days: number, interests: PlaceCat[], pace: Pace): Record<number, Stop[]> {
  const { max, limit } = PACE[pace];
  const pool = placesOf(dest).sort((a, b) => score(b, interests) - score(a, interests));
  const used = new Set<string>();
  const plans: Record<number, Stop[]> = {};
  for (let day = 1; day <= days; day++) {
    let plan: Stop[] = [];
    for (const se of SESSIONS) {
      let inSession = 0;
      while (plan.length < max && inSession < 2) {
        const last = plan[plan.length - 1];
        const rank = (p: string) => (last ? travel(last.p, p).min : 0) - score(p, interests) * 20
          - (se.key === 'Tối' && PLACES[p].cat === 'food' ? 30 : 0);
        const next = pool.filter(p => !used.has(p)).sort((a, b) => rank(a) - rank(b))
          .map(p => fits(analyze(plan).stops, p, PLACES[p].duration, [se.from, se.to]).find(f => ok(analyze(f.plan), limit)))
          .find(Boolean);
        if (!next) break;
        plan = next.plan;
        used.add(plan.find(x => x.s === next.s)!.p);
        inSession++;
      }
    }
    plans[day] = plan;
  }
  return plans;
}

export const sessionOf = (s: number) => (SESSIONS.find(x => s >= x.from && s < x.to)?.key ?? 'Trưa').toLowerCase();
