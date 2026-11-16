import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { occursOn } from '@/store';
import type { Task } from '@/store/types';

import { addDays, fmtTime, parseKey, todayKey } from './time';

/** Minutes before a task's start that its reminder fires. */
const LEAD = 5;
/** Days ahead to schedule; re-synced on every launch and every task change. */
const HORIZON = 7;

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
}

/** Ask for permission; false when the user refuses (or on web, which has no local notifications here). */
export async function askReminderPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const cur = await Notifications.getPermissionsAsync();
  if (cur.granted) return true;
  return (await Notifications.requestPermissionsAsync()).granted;
}

/** Replace every scheduled reminder with one per upcoming task occurrence. */
export async function syncReminders(tasks: Task[], on: boolean): Promise<void> {
  if (Platform.OS === 'web') return;
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!on || !(await Notifications.getPermissionsAsync()).granted) return;
  const now = Date.now();
  const today = todayKey();
  for (let i = 0; i < HORIZON; i++) {
    const key = addDays(today, i);
    for (const t of tasks) {
      if (t.start === null || t.kind || t.doneDates.includes(key) || !occursOn(t, key)) continue;
      const at = parseKey(key);
      at.setMinutes(t.start - LEAD);
      if (at.getTime() <= now) continue;
      await Notifications.scheduleNotificationAsync({
        content: { title: t.title, body: `Bắt đầu lúc ${fmtTime(t.start)}` },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at },
      });
    }
  }
}
