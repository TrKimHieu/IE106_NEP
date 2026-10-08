// Local notifications (they work in Expo Go; remote push would need a development build and a server).
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { Trip } from '@/data/types';
import { upcomingReminders } from '@/features/trip/reminders';

export type NotifyStatus = 'ok' | 'denied' | 'unsupported';
const CHANNEL = 'reminders';
let configured = false;

function configure() {
  if (configured || Platform.OS === 'web') return;
  configured = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldPlaySound: true, shouldSetBadge: false, shouldShowBanner: true, shouldShowList: true }),
  });
  if (Platform.OS === 'android') {
    Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Nhắc giờ xuất phát', importance: Notifications.AndroidImportance.HIGH, lightColor: '#3D5AFE',
    }).catch(() => {});
  }
}

async function allowed(ask: boolean): Promise<NotifyStatus> {
  if (Platform.OS === 'web') return 'unsupported';
  configure();
  const cur = await Notifications.getPermissionsAsync();
  if (cur.granted) return 'ok';
  if (!ask || !cur.canAskAgain) return 'denied';
  return (await Notifications.requestPermissionsAsync()).granted ? 'ok' : 'denied';
}

/** Replace every scheduled reminder with the current plan. Asks for permission only when `ask` is true. */
export async function syncReminders(trips: Trip[], enabled: boolean, ask = false): Promise<NotifyStatus> {
  if (Platform.OS === 'web') return 'unsupported';
  configure();
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!enabled) return 'ok';
  const status = await allowed(ask);
  if (status !== 'ok') return status;
  for (const r of upcomingReminders(trips, new Date())) {
    await Notifications.scheduleNotificationAsync({
      identifier: r.id,
      content: { title: r.title, body: r.body },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.at, channelId: CHANNEL },
    });
  }
  return 'ok';
}

/** Fire a sample reminder in 5 seconds so the feature can be shown without waiting for a real trip. */
export async function sendTestReminder(): Promise<NotifyStatus> {
  const status = await allowed(true);
  if (status !== 'ok') return status;
  await Notifications.scheduleNotificationAsync({
    content: { title: 'Sắp tới giờ đi: Chợ Đà Lạt', body: '08:00 · Đà Lạt mùa dã quỳ · còn 30 phút' },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 5, channelId: CHANNEL },
  });
  return 'ok';
}
