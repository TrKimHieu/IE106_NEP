import AsyncStorage from '@react-native-async-storage/async-storage';
import { countedOn as countedOnDay } from '@/lib/taskSchedule';
import { createContext, useContext, useEffect, useMemo, useReducer, useState, type ReactNode } from 'react';

import { DEFAULT_SETTINGS, seedState, uid } from './seed';
import { ACCENTS, DEFAULT_ACCENT, LEGACY_PALETTES, PALETTE } from '@/lib/palette';
import { migrateState } from '@/lib/migrate';
import { markDoneOn } from '@/lib/reminderPlan';
import { retire } from '@/lib/packs';
import { undoPatches, type Move } from '@/lib/replan';
import { streakHistory } from '@/lib/streak';
import { FALLBACK_TAG } from '@/lib/tags';
import { todayKey } from '@/lib/time';

import type { Comment, Post, Settings, State, Task } from './types';

const KEY = 'nep:v1';
/** Quiet time after the last change before saving to disk. */
const SAVE_DELAY_MS = 400;

export type Action =
  | { type: 'hydrate'; state: State }
  | { type: 'add'; task: Task }
  | { type: 'update'; id: string; patch: Partial<Task> }
  | { type: 'patchMany'; patches: { id: string; patch: Partial<Task> }[] }
  | { type: 'undoMoves'; moves: Move[]; before: Move[] }
  | { type: 'delete'; id: string }
  | { type: 'duplicate'; id: string }
  | { type: 'toggleDone'; id: string; date: string }
  | { type: 'markDone'; id: string; date: string }
  | { type: 'toggleSubtask'; id: string; subId: string }
  | { type: 'settings'; patch: Partial<Settings> }
  | { type: 'login'; session: { email: string; name: string }; registering?: boolean }
  | { type: 'logout' }
  | { type: 'replaceTask'; id: string; tasks: Task[] }
  | { type: 'undoTaskEdit'; before: Task; after: Task[] }
  | { type: 'post'; post: Post }
  | { type: 'editPost'; id: string; patch: Pick<Post, 'text' | 'image' | 'packId'> }
  | { type: 'deletePost'; id: string }
  | { type: 'restorePost'; post: Post; index: number; interactions?: NonNullable<State['settings']['postState']>[string] }
  | { type: 'likePost'; id: string }
  | { type: 'commentPost'; id: string; comment: Comment }
  | { type: 'joinPack'; tasks: Task[] }
  | { type: 'leavePack'; packId: string }
  | { type: 'restartPack'; tasks: Task[] }
  | { type: 'addTag'; name: string }
  | { type: 'renameTag'; from: string; to: string }
  | { type: 'deleteTag'; name: string };

export function reducer(state: State, a: Action): State {
  const map = (fn: (t: Task) => Task) => state.tasks.map(fn);
  switch (a.type) {
    case 'hydrate':
      return a.state;
    case 'add':
      return { ...state, tasks: [...state.tasks, a.task] };
    case 'update':
      return { ...state, tasks: map((t) => (t.id === a.id ? { ...t, ...a.patch } : t)) };
    case 'undoMoves':
      // Computed on the current tasks, so a task done or re-timed after the replan keeps that change.
      return reducer(state, { type: 'patchMany', patches: undoPatches(state.tasks, a.moves, a.before) });
    case 'patchMany': {
      const byId = new Map(a.patches.map((p) => [p.id, p.patch]));
      return { ...state, tasks: map((t) => (byId.has(t.id) ? { ...t, ...byId.get(t.id) } : t)) };
    }
    case 'delete':
      return { ...state, tasks: state.tasks.filter((t) => t.id !== a.id) };
    case 'duplicate': {
      const src = state.tasks.find((t) => t.id === a.id);
      if (!src) return state;
      const copy: Task = {
        ...src,
        id: uid(),
        kind: undefined,
        doneDates: [],
        subtasks: src.subtasks.map((s) => ({ ...s, id: uid(), done: false })),
      };
      return { ...state, tasks: [...state.tasks, copy] };
    }
    case 'markDone':
      return { ...state, tasks: markDoneOn(state.tasks, a.id, a.date) };
    case 'toggleDone':
      return {
        ...state,
        tasks: map((t) =>
          t.id !== a.id
            ? t
            : { ...t, doneDates: t.doneDates.includes(a.date) ? t.doneDates.filter((d) => d !== a.date) : [...t.doneDates, a.date] },
        ),
      };
    case 'toggleSubtask':
      return {
        ...state,
        tasks: map((t) =>
          t.id !== a.id ? t : { ...t, subtasks: t.subtasks.map((s) => (s.id === a.subId ? { ...s, done: !s.done } : s)) },
        ),
      };
    case 'settings': {
      const settings = { ...state.settings, ...a.patch };
      // Keep the built-in wake/sleep anchors in sync with the settings.
      const tasks = state.tasks.map((t) =>
        t.kind === 'wake' ? { ...t, start: settings.wake } : t.kind === 'sleep' ? { ...t, start: settings.sleep } : t,
      );
      return { tasks, settings };
    }
    case 'login': {
      const { settings } = state;
      const name = a.registering || settings.name === DEFAULT_SETTINGS.name ? a.session.name : settings.name;
      return { ...state, settings: { ...settings, session: a.session, name, onboarded: !a.registering && settings.onboarded } };
    }
    case 'logout':
      // Tasks stay on the device; only the session goes.
      return { ...state, settings: { ...state.settings, session: null } };
    case 'replaceTask':
      return { ...state, tasks: state.tasks.flatMap((t) => (t.id === a.id ? a.tasks : [t])) };
    case 'undoTaskEdit': {
      if (!a.after.every((edited) => state.tasks.find((task) => task.id === edited.id) === edited)) return state;
      const added = new Set(a.after.filter((task) => task.id !== a.before.id).map((task) => task.id));
      return { ...state, tasks: state.tasks.filter((task) => !added.has(task.id)).map((task) => task.id === a.before.id ? a.before : task) };
    }
    case 'likePost': {
      const ps = state.settings.postState ?? {};
      const cur = ps[a.id] ?? {};
      return { ...state, settings: { ...state.settings, postState: { ...ps, [a.id]: { ...cur, liked: !cur.liked } } } };
    }
    case 'commentPost': {
      if (!a.comment.text.trim()) return state;
      const ps = state.settings.postState ?? {};
      const cur = ps[a.id] ?? {};
      const comment = { ...a.comment, text: a.comment.text.trim() };
      return { ...state, settings: { ...state.settings, postState: { ...ps, [a.id]: { ...cur, comments: [...(cur.comments ?? []), comment] } } } };
    }
    case 'editPost': {
      const posts = state.settings.posts ?? [];
      if (!posts.some((p) => p.id === a.id)) return state;
      return { ...state, settings: { ...state.settings, posts: posts.map((p) => p.id === a.id ? { ...p, ...a.patch } : p) } };
    }
    case 'deletePost': {
      const posts = state.settings.posts ?? [];
      if (!posts.some((p) => p.id === a.id)) return state;
      const postState = { ...state.settings.postState };
      delete postState[a.id];
      return { ...state, settings: { ...state.settings, posts: posts.filter((p) => p.id !== a.id), postState } };
    }
    case 'restorePost': {
      const posts = [...(state.settings.posts ?? [])];
      if (posts.some((p) => p.id === a.post.id)) return state;
      posts.splice(a.index, 0, a.post);
      const postState = a.interactions ? { ...state.settings.postState, [a.post.id]: a.interactions } : state.settings.postState;
      return { ...state, settings: { ...state.settings, posts, postState } };
    }
    case 'post':
      return { ...state, settings: { ...state.settings, posts: [a.post, ...(state.settings.posts ?? [])] } };
    case 'joinPack':
      return { ...state, tasks: [...state.tasks, ...a.tasks] };
    case 'leavePack':
      // Past days stay as history (streak, levels); only the schedule from today on goes.
      return { ...state, tasks: [...state.tasks.filter((t) => t.packId !== a.packId), ...retire(state.tasks.filter((t) => t.packId === a.packId), todayKey())] };
    case 'restartPack':
      return { ...state, tasks: a.tasks };
    case 'addTag': {
      const name = a.name.trim();
      if (!name || state.settings.tags.includes(name)) return state;
      return { ...state, settings: { ...state.settings, tags: [...state.settings.tags, name] } };
    }
    case 'renameTag': {
      const to = a.to.trim();
      if (!to || a.from === FALLBACK_TAG || state.settings.tags.includes(to)) return state;
      return {
        tasks: map((t) => (t.tag === a.from ? { ...t, tag: to } : t)),
        settings: { ...state.settings, tags: state.settings.tags.map((x) => (x === a.from ? to : x)) },
      };
    }
    case 'deleteTag':
      if (a.name === FALLBACK_TAG) return state;
      return {
        tasks: map((t) => (t.tag === a.name ? { ...t, tag: FALLBACK_TAG } : t)),
        settings: { ...state.settings, tags: state.settings.tags.filter((x) => x !== a.name) },
      };
  }
}

type Store = State & {
  ready: boolean;
  dispatch: (a: Action) => void;
  /** The day shown on the timeline. New tasks default to today until explicitly reassigned. Not persisted. */
  viewDate: string;
  setViewDate: (d: string | ((prev: string) => string)) => void;
};
const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, () => seedState(DEFAULT_SETTINGS));
  const [ready, setReady] = useState(false);
  const [viewDate, setViewDate] = useState(todayKey());

  // When midnight passes, anyone looking at "today" moves to the new today.
  useEffect(() => {
    let last = todayKey();
    const id = setInterval(() => {
      const k = todayKey();
      if (k === last) return;
      setViewDate((v) => (v === last ? k : v));
      last = k;
    }, 30_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    let raw: string | null = null;
    AsyncStorage.getItem(KEY)
      .then((r) => {
        raw = r;
        if (raw) {
          const loaded = JSON.parse(raw) as State;
          if (!Array.isArray(loaded?.tasks)) throw new Error('bad tasks');
          // Migrate before defaults are merged in, so an absent session is told apart from a signed-out one.
          const parsed = migrateState({ ...loaded, settings: loaded.settings ?? ({} as State['settings']) });
          const settings = { ...DEFAULT_SETTINGS, ...parsed.settings };
          // Accents from the earlier coral design are not in the new set: move them to the default.
          if (!(ACCENTS as readonly string[]).includes(settings.accent)) settings.accent = DEFAULT_ACCENT;
          // Task colors from the earlier saturated palette map to their softer counterparts.
          const remap = new Map(LEGACY_PALETTES.flatMap((old) => old.map((c, i) => [c.toLowerCase(), PALETTE[i]] as const)));
          const tasks = parsed.tasks.map((x) => ({ ...x, color: remap.get(x.color.toLowerCase()) ?? x.color }));
          dispatch({ type: 'hydrate', state: { tasks, settings } });
        }
      })
      // Unreadable data: park it under a backup key before the seed overwrites it.
      .catch(() => (raw ? AsyncStorage.setItem(`${KEY}:backup:${Date.now()}`, raw).catch(() => {}) : undefined))
      .finally(() => setReady(true));
  }, []);

  // Saving serialises every task; doing it on each tap made ticks (subtasks above all) feel slow.
  // Save once taps settle; _layout also calls saveState when the app leaves the foreground.
  useEffect(() => {
    if (!ready) return;
    const id = setTimeout(() => AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {}), SAVE_DELAY_MS);
    return () => clearTimeout(id);
  }, [state, ready]);

  const value = useMemo(() => ({ ...state, ready, dispatch, viewDate, setViewDate }), [state, ready, viewDate]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** Write state to disk now (the provider otherwise saves a moment after the last change). */
export function saveState(state: State): void {
  AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore must be used inside StoreProvider');
  return s;
}

/** The practice tour can provide its own reducer and date without touching the saved store. */
export function PracticeStoreBoundary({ value, children }: { value: Store | null; children: ReactNode }) {
  const real = useStore();
  return <Ctx.Provider value={value ?? real}>{children}</Ctx.Provider>;
}

export function useAccent(): string {
  return useStore().settings.accent;
}

export { dayTasks, tasksOn, occursOn, unscheduledOn, countedOn } from '@/lib/taskSchedule';

export function inboxTasks(tasks: Task[]): Task[] {
  return tasks.filter((t) => t.date === null && !t.doneDates.length);
}

export function isDone(t: Task, date: string): boolean {
  return t.doneDates.includes(date);
}

/** Tasks completed on `date`: the same set the day's "x/y việc xong" counts, so the week chart matches the Hôm nay card. */
export function doneOn(tasks: Task[], date: string): number {
  return countedOnDay(tasks, date).filter((t) => t.doneDates.includes(date)).length;
}

/** Current streak: same rule as badges and stats (real scheduled tasks, earned rest days bridge misses). */
export function streak(tasks: Task[]): number {
  return streakHistory(tasks, todayKey()).current;
}
