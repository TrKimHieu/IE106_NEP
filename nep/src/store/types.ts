import type { IconName } from '@/components/Icon';

export type Subtask = { id: string; title: string; done: boolean; notes?: string };

export type Task = {
  id: string;
  title: string;
  icon: IconName;
  color: string;
  /** Assigned day. Null puts the task in the Inbox; new tasks default to today. */
  date: string | null;
  /** Minutes since midnight; null = not timed yet (may still belong to a day). */
  start: number | null;
  /** Estimated minutes. 0 = no duration set (start-only task). */
  duration: number;
  repeat: 'none' | 'daily';
  /** Custom repeat: weekdays (Mon = 0 ... Sun = 6) a 'daily' task runs on. Absent = every day. */
  days?: number[];
  /** Last day (YYYY-MM-DD) a repeating task runs; absent = no end. */
  until?: string;
  /** Days a repeating series skips, e.g. after "chỉ hôm nay" edits. */
  skipDates?: string[];
  /** Tag name from Settings.tags. Filled by migrateState for old data. */
  tag?: string;
  /** Habit pack this task was created from. */
  packId?: string;
  /** Pack id of a finished or left run kept as history (packId is cleared). */
  packRun?: string;
  /** Dates (YYYY-MM-DD) on which this task was completed. */
  doneDates: string[];
  notes: string;
  subtasks: Subtask[];
  /** Minutes before start to remind; undefined = 5, null = off. */
  remindBefore?: number | null;
  /** The two built-in daily anchors driven by onboarding. */
  kind?: 'wake' | 'sleep';
};

export type Layout = 'full' | 'simplified' | 'minimal';
export type ThemeMode = 'system' | 'light' | 'dark';

export type QuickTask = { title: string; icon: IconName; duration: number; color: string; tag?: string };

export type Settings = {
  onboarded: boolean;
  accent: string;
  layout: Layout;
  wake: number;
  sleep: number;
  notifications: boolean;
  name: string;
  /** Birthday as 'MM-DD' (no year needed); marks that day on the month calendar. */
  birthday?: string;
  /** data: URI of the profile photo (kept inline so it survives cache purges and works on web). */
  avatar: string | null;
  theme: ThemeMode;
  /** User-editable templates shown on the first step of the task form. */
  quickTasks: QuickTask[];
  /** Tag names, in display order. */
  tags: string[];
  /** Mock sign-in; null = signed out. */
  session: { email: string; name: string } | null;
  /** Email to prefill on the login screen, kept when "Ghi nhớ email" is ticked. Never the password. */
  savedEmail?: string;
  /** Posts the user shared to Bảng tin (newest first). */
  posts?: Post[];
  /** The user's likes and comments, by post id (sample posts live in code, so these sit here). */
  postState?: Record<string, { liked?: boolean; comments?: Comment[] }>;
  /** Badge ids already announced with a toast. */
  seenBadges?: string[];
  /** Floating Nếp AI bubble; absent = on. */
  aiAssistant?: boolean;
  /** lastDone date of the absence whose welcome was already shown. */
  comebackSeen?: string;
};

export type Comment = { id: string; author: string; text: string; createdAt?: number; at?: string };

export type Post = {
  id: string;
  author: string;
  at: string;
  createdAt?: number;
  text: string;
  card?: { title: string; lines: string[] };
  /** data: or file URI of an attached photo. */
  image?: string;
  /** Attached habit pack, by id in PACKS. */
  packId?: string;
  /** Likes from others (seeded on sample posts). */
  likes?: number;
  comments?: Comment[];
};

export type State = { tasks: Task[]; settings: Settings };
