import type { IconName } from '@/components/Icon';

export type Subtask = { id: string; title: string; done: boolean };

export type Task = {
  id: string;
  title: string;
  icon: IconName;
  color: string;
  /** null = in the Inbox (unscheduled). */
  date: string | null;
  /** Minutes since midnight; null for Inbox tasks. */
  start: number | null;
  /** Minutes. 0 = a point-in-time task (e.g. wake up). */
  duration: number;
  repeat: 'none' | 'daily';
  /** Dates (YYYY-MM-DD) on which this task was completed. */
  doneDates: string[];
  notes: string;
  subtasks: Subtask[];
  /** The two built-in daily anchors driven by onboarding. */
  kind?: 'wake' | 'sleep';
};

export type Layout = 'full' | 'simplified' | 'minimal';
export type ThemeMode = 'system' | 'light' | 'dark';

export type Settings = {
  onboarded: boolean;
  accent: string;
  layout: Layout;
  wake: number;
  sleep: number;
  notifications: boolean;
  name: string;
  /** data: URI of the profile photo (kept inline so it survives cache purges and works on web). */
  avatar: string | null;
  theme: ThemeMode;
};

export type State = { tasks: Task[]; settings: Settings };
