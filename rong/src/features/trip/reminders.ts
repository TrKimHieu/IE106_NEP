// Which "time to leave" reminders to schedule: 30 minutes before every future stop, soonest first.
import { PLACES } from '@/data/places';
import type { Trip } from '@/data/types';
import { addDays, parseDate } from '@/lib/dates';
import { hm } from '@/lib/format';

export const LEAD_MINUTES = 30;
/** iOS keeps at most 64 scheduled notifications per app; stay well under it. */
export const MAX_REMINDERS = 40;

export interface Reminder { id: string; at: Date; title: string; body: string }

export function upcomingReminders(trips: Trip[], now: Date, lead = LEAD_MINUTES, limit = MAX_REMINDERS): Reminder[] {
  const out: Reminder[] = [];
  for (const t of trips) {
    for (let d = 1; d <= t.days; d++) {
      const day = addDays(parseDate(t.start), d - 1);
      for (const x of t.plans[d] ?? []) {
        const at = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, x.s - lead);
        if (at <= now) continue;
        out.push({
          id: `${t.id}:${d}:${x.p}`, at,
          title: `Sắp tới giờ đi: ${PLACES[x.p].name}`,
          body: `${hm(x.s)} · ${t.name} · còn ${lead} phút`,
        });
      }
    }
  }
  return out.sort((a, b) => a.at.getTime() - b.at.getTime()).slice(0, limit);
}
