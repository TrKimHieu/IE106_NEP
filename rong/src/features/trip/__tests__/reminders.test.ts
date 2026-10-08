import { seedTrips } from '@/data/seed';
import { MAX_REMINDERS, upcomingReminders } from '../reminders';

const trips = seedTrips();
const dalat = trips['dalat-1212'];

describe('upcomingReminders', () => {
  it('reminds 30 minutes before each stop of a future trip, soonest first', () => {
    const list = upcomingReminders([dalat], new Date(2026, 9, 8, 9, 0));
    expect(list).toHaveLength(10);
    expect(list[0]).toMatchObject({ id: 'dalat-1212:1:cho', title: 'Sắp tới giờ đi: Chợ Đà Lạt' });
    expect(list[0].at).toEqual(new Date(2026, 11, 12, 7, 30));
    for (let i = 1; i < list.length; i++) expect(list[i].at.getTime()).toBeGreaterThanOrEqual(list[i - 1].at.getTime());
  });
  it('skips stops whose reminder time has passed', () => {
    // 09:30: Hồ Xuân Hương (09:00, reminder 08:30) is past, Đồi chè (10:30, reminder 10:00) is still ahead
    const list = upcomingReminders([dalat], new Date(2026, 11, 12, 9, 30));
    expect(list.map(r => r.id)).not.toContain('dalat-1212:1:ho');
    expect(list.map(r => r.id)).toContain('dalat-1212:1:che');
  });
  it('ignores finished trips and respects the platform limit', () => {
    const all = upcomingReminders(Object.values(trips), new Date(2026, 9, 8));
    expect(all.some(r => r.id.startsWith('sapa'))).toBe(false);
    expect(all.length).toBeLessThanOrEqual(MAX_REMINDERS);
    expect(upcomingReminders(Object.values(trips), new Date(2026, 9, 8), 30, 3)).toHaveLength(3);
  });
});
