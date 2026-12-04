// Nếp schedules reminders through the native notification APIs.
export async function askReminderPermission(): Promise<boolean> {
  return false;
}

export async function syncReminders(): Promise<void> {}

export function listenReminderActions(): () => void {
  return () => {};
}
