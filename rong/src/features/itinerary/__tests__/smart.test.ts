import { PLACES, placesOf } from '@/data/places';
import { DALAT_PLANS } from '@/data/seed';
import type { Stop } from '@/data/types';
import { analyze, generatePlan, LOAD_LIMIT, openHours, optimize, reorder, shiftFrom, slots, travel } from '../smart';

const pct = (v: number) => Math.round(v * 100);
const clean = (plan: Stop[]) => analyze(plan).stops.every(s => !s.late && !s.closed);

describe('travel', () => {
  it('estimates motorbike minutes from real coordinates', () => {
    expect(travel('cho', 'ho').min).toBe(7);
    expect(travel('ho', 'che').min).toBe(47);
    expect(travel('che', 'tho').min).toBe(48);
  });
});

describe('opening hours', () => {
  it('parses ranges and "Cả ngày"', () => {
    expect(openHours('dem')).toEqual([1020, 1380]);
    expect(openHours('ho')).toEqual([0, 1440]);
  });
  it('flags a stop scheduled while the place is closed', () => {
    expect(analyze([{ p: 'dem', s: 600, d: 60 }]).stops[0].closed).toBe(true);
    expect(analyze([{ p: 'dem', s: 1140, d: 60 }]).stops[0].closed).toBe(false);
  });
});

describe('analyze', () => {
  it('finds day 1 morning overloaded at 85%', () => {
    const a = analyze(DALAT_PLANS[1]);
    expect(pct(a.loads[0].load)).toBe(85);
    expect(clean(DALAT_PLANS[1])).toBe(true);
  });
  it('keeps days 2 and 3 under the limit', () => {
    for (const d of [2, 3]) expect(analyze(DALAT_PLANS[d]).loads.every(l => l.load <= LOAD_LIMIT)).toBe(true);
  });
  it('flags a stop that cannot be reached in time', () => {
    expect(analyze([{ p: 'ho', s: 540, d: 40 }, { p: 'che', s: 600, d: 60 }]).stops[1].late).toBe(27);
  });
});

describe('optimize', () => {
  it('moves Đồi chè Cầu Đất to 14:00 and brings the morning to 34%', () => {
    const r = optimize(DALAT_PLANS[1])!;
    expect(r.moved).toBe('che');
    expect(r.to).toBe(14 * 60);
    expect(pct(r.after.loads[0].load)).toBe(34);
    expect(pct(r.after.loads[1].load)).toBe(74);
    expect(clean(r.plan)).toBe(true);
  });
  it('suggests nothing for a day that is already fine', () => {
    expect(optimize(DALAT_PLANS[2])).toBeNull();
  });
  it('never mutates the plan it receives', () => {
    const plan = DALAT_PLANS[1].map(s => ({ ...s }));
    optimize(plan);
    expect(plan).toEqual(DALAT_PLANS[1]);
  });
});

describe('slots', () => {
  it('offers at most three reachable slots outside lunch and inside opening hours', () => {
    const list = slots(DALAT_PLANS[2], 'tuyen');
    expect(list.length).toBeGreaterThan(0);
    expect(list.length).toBeLessThanOrEqual(3);
    for (const sl of list) {
      expect(sl.s < 720 || sl.s >= 840).toBe(true);
      expect(clean(sl.plan)).toBe(true);
    }
  });
  it('only offers evening slots for a night market', () => {
    for (const sl of slots(DALAT_PLANS[2], 'dem')) expect(sl.s).toBeGreaterThanOrEqual(1020);
  });
});

describe('shiftFrom', () => {
  it('pushes the late stop and everything after it, rounded to 15 minutes', () => {
    const out = shiftFrom(DALAT_PLANS[1], 'ho', 35);
    expect(out.map(x => x.s)).toEqual([480, 585, 675, 1035, 1185]);
  });
});

describe('reorder', () => {
  it('keeps the time slots and swaps the places', () => {
    const out = reorder(DALAT_PLANS[3], ['robin', 'cafe']);
    expect(out).toEqual([{ p: 'robin', s: 450, d: 90 }, { p: 'cafe', s: 540, d: 60 }]);
  });
});

describe('generatePlan', () => {
  it.each(['dalat', 'hoian', 'sapa'])('builds a clean, non-repeating plan for %s', dest => {
    const plans = generatePlan(dest, 3, ['food', 'nature'], 'normal');
    const all = Object.values(plans).flat();
    expect(all.length).toBeGreaterThan(3);
    expect(new Set(all.map(x => x.p)).size).toBe(all.length);
    for (const day of Object.values(plans)) {
      expect(clean(day)).toBe(true);
      expect(analyze(day).loads.every(l => l.load <= 0.75)).toBe(true);
      for (const x of day) expect(PLACES[x.p].dest).toBe(dest);
    }
  });
  it('fits more stops into a packed pace than a relaxed one', () => {
    const count = (pace: 'relaxed' | 'packed') => Object.values(generatePlan('dalat', 2, ['food'], pace)).flat().length;
    expect(count('packed')).toBeGreaterThan(count('relaxed'));
    expect(placesOf('dalat').length).toBeGreaterThan(count('packed') - 1);
  });
});
