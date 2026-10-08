import { seedTrips } from '@/data/seed';
import { clockFor, dayLabel, nextSaturdays, phaseOf, rangeLabel } from '../dates';

const trip = seedTrips()['dalat-1212'];

describe('dates', () => {
  it('labels trip days', () => {
    expect(dayLabel(trip, 1)).toBe('T7 · 12/12');
    expect(dayLabel(trip, 3)).toBe('T2 · 14/12');
    expect(rangeLabel(trip)).toBe('12–14/12');
  });
  it('is "before" with a countdown on the real clock', () => {
    const p = phaseOf(trip, clockFor(trip, null, new Date(2026, 9, 8, 9, 0)));
    expect(p).toEqual({ kind: 'before', daysLeft: 65 });
  });
  it('follows the demo clock for that trip only', () => {
    expect(phaseOf(trip, clockFor(trip, { tripId: trip.id, day: 2, minute: 600 }))).toEqual({ kind: 'during', day: 2, minute: 600 });
    expect(phaseOf(trip, clockFor(trip, { tripId: trip.id, after: true }))).toEqual({ kind: 'after' });
    expect(phaseOf(trip, clockFor(trip, { tripId: 'other', day: 1, minute: 0 }, new Date(2026, 9, 8))).kind).toBe('before');
  });
  it('offers upcoming Saturdays', () => {
    const s = nextSaturdays(new Date(2026, 9, 8), 3);
    expect(s.map(d => d.getDay())).toEqual([6, 6, 6]);
    expect(s[0].getDate()).toBe(10);
  });
});
