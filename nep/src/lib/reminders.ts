import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { Task } from '@/store/types';

import { reminderPlan, serial, shouldMarkDone, staleSnooze } from './reminderPlan';
import { todayKey } from './time';

const CATEGORY = 'task';
/** Minutes a reminder is pushed back by its "Hoãn" button. */
export const SNOOZE_MIN = 15;
/** Id of the last notification response already handled, so a replay on launch is ignored. */
const LAST_KEY = 'nep:lastNotif';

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

let categoryReady: Promise<unknown> | null = null;
const ensureCategory = () =>
  (categoryReady ??= Notifications.setNotificationCategoryAsync(CATEGORY, [
    { identifier: 'done', buttonTitle: 'Xong', options: { opensAppToForeground: false } },
    { identifier: 'snooze', buttonTitle: `Hoãn ${SNOOZE_MIN} phút`, options: { opensAppToForeground: false } },
  ]).catch((e) => { categoryReady = null; throw e; }));

/** Replace every planned reminder with the current plan. Snoozed reminders are kept while still useful. */
export async function syncReminders(tasks: Task[], on: boolean): Promise<void> {
  if (Platform.OS === 'web') return;
  return syncSerial({ tasks, on });
}

// One sync at a time: overlapping runs would each schedule the full plan and every reminder would fire twice.
const syncSerial = serial(async ({ tasks, on }: { tasks: Task[]; on: boolean }) => {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const drop = scheduled.filter((n) => !n.content.data?.snooze || staleSnooze(tasks, n.content.data as { taskId?: string; date?: string }, on));
  await Promise.all(drop.map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)));
  if (!on || !(await Notifications.getPermissionsAsync()).granted) return;
  await ensureCategory();
  for (const r of reminderPlan(tasks, todayKey(), new Date())) {
    await Notifications.scheduleNotificationAsync({
      content: { title: r.title, body: r.body, categoryIdentifier: CATEGORY, data: { taskId: r.taskId, date: r.date } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.at },
    });
  }
});

/** Handle the "Xong" and "Hoãn" buttons, including a press that happened while the app was closed. */
export function listenReminderActions(getTasks: () => Task[], markDone: (taskId: string, date: string) => void): () => void {
  if (Platform.OS === 'web') return () => {};
  // Claimed synchronously, before any await, so the listener and the launch replay cannot both handle one press.
  const claimed = new Set<string>();
  const handle = async (res: Notifications.NotificationResponse | null) => {
    if (!res || res.actionIdentifier === Notifications.DEFAULT_ACTION_IDENTIFIER) return;
    const req = res.notification.request;
    if (claimed.has(req.identifier)) return;
    claimed.add(req.identifier);
    if ((await AsyncStorage.getItem(LAST_KEY)) === req.identifier) return;
    await AsyncStorage.setItem(LAST_KEY, req.identifier);
    const { taskId, date } = (req.content.data ?? {}) as { taskId?: string; date?: string };
    if (!taskId || !date) return;
    if (res.actionIdentifier === 'done' && shouldMarkDone(getTasks(), taskId, date)) markDone(taskId, date);
    if (res.actionIdentifier === 'snooze') {
      await Notifications.scheduleNotificationAsync({
        content: { title: req.content.title ?? '', body: req.content.body ?? '', categoryIdentifier: CATEGORY, data: { taskId, date, snooze: true } },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: SNOOZE_MIN * 60 },
      });
    }
    await Notifications.dismissNotificationAsync(req.identifier);
  };
  const sub = Notifications.addNotificationResponseReceivedListener((r) => { handle(r).catch(() => {}); });
  Notifications.getLastNotificationResponseAsync().then(handle).catch(() => {});
  return () => sub.remove();
}
