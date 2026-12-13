import { router } from 'expo-router';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { BackHandler, Keyboard, Platform, type ViewInstance } from 'react-native';

import { PracticeStoreBoundary, reducer, useStore, type Action } from '@/store';
import type { State } from '@/store/types';
import { todayKey } from '@/lib/time';
import { advanceTour, STEPS, type TourOrigin, type TourRun, type TourTargetId } from './steps';

type TourControl = {
  run: TourRun | null;
  begin: (origin: TourOrigin) => void;
  finish: () => void;
  advance: (id: TourTargetId | 'next', taskId?: string) => void;
  next: (index: number) => void;
  allows: (id?: TourTargetId) => boolean;
  register: (id: TourTargetId, view: ViewInstance | null) => void;
  getTarget: (id: TourTargetId) => ViewInstance | undefined;
};

const Context = createContext<TourControl | null>(null);
export const useTour = () => useContext(Context);

export function useTourTarget(id?: TourTargetId) {
  const register = useTour()?.register;
  return useCallback((view: ViewInstance | null) => {
    if (id) register?.(id, view);
  }, [id, register]);
}

export function TourProvider({ children }: { children: ReactNode }) {
  const real = useStore();
  const [run, setRun] = useState<TourRun | null>(null);
  const [state, setState] = useState<State | null>(null);
  const [viewDate, setViewDate] = useState(todayKey);
  const current = useRef<TourRun | null>(null);
  const targets = useRef(new Map<TourTargetId, ViewInstance>());

  const register = useCallback((id: TourTargetId, view: ViewInstance | null) => {
    if (view) targets.current.set(id, view);
    else targets.current.delete(id);
  }, []);
  const getTarget = useCallback((id: TourTargetId) => targets.current.get(id), []);
  const begin = useCallback((origin: TourOrigin) => {
    if (current.current) return;
    const first = { index: 0, origin };
    current.current = first;
    const date = todayKey();
    const sample = { date, start: null, duration: 15, repeat: 'none' as const, color: real.settings.accent, icon: 'book' as const, tag: 'Cá nhân', notes: '', subtasks: [] };
    setState({
      tasks: [
        { ...sample, id: 'tour-example-done', title: 'Đọc vài trang sách', doneDates: [date] },
        { ...sample, id: 'tour-example-todo', title: 'Chuẩn bị đồ ngày mai', doneDates: [] },
      ],
      settings: { ...real.settings, notifications: false, posts: [], postState: {}, seenBadges: [], aiAssistant: false },
    });
    setViewDate(date);
    setRun(first);
    router.replace({ pathname: '/', params: { reset: String(Date.now()) } });
  }, [real.settings]);

  const finish = useCallback(() => {
    const active = current.current;
    if (!active) return;
    current.current = null;
    Keyboard.dismiss();
    const destination = active.origin === 'profile' ? '/profile' : '/';
    router.dismissTo(destination);
    router.navigate(destination);
    setRun(null);
    setState(null);
  }, []);

  const advance = useCallback((id: TourTargetId | 'next', taskId?: string) => {
    const active = current.current;
    if (!active) return;
    const next = advanceTour(active, id, taskId);
    if (next === active) return;
    if (next.index === STEPS.length) { finish(); return; }
    current.current = next;
    setRun(next);
  }, [finish]);

  const dispatch = useCallback((action: Action) => {
    const active = current.current;
    if (!active) return;
    if (action.type === 'add' && advanceTour(active, 'task.save', action.task.id) === active) return;
    if (action.type === 'toggleDone' && advanceTour(active, 'task.done', action.id) === active) return;
    setState((old) => old ? reducer(old, action) : old);
    if (action.type === 'add') advance('task.save', action.task.id);
    if (action.type === 'toggleDone') advance('task.done', action.id);
  }, [advance]);
  const next = useCallback((index: number) => {
    if (current.current?.index === index) advance('next');
  }, [advance]);

  const allows = useCallback((id?: TourTargetId) => {
    const active = current.current;
    return !active || (!!id && (STEPS[active.index].target as readonly string[]).includes(id));
  }, []);

  useEffect(() => {
    if (!run) return;
    if (Platform.OS === 'web') {
      const escape = (event: KeyboardEvent) => {
        if (event.key === 'Escape') { event.preventDefault(); finish(); }
      };
      document.addEventListener('keydown', escape);
      return () => document.removeEventListener('keydown', escape);
    }
    const back = BackHandler.addEventListener('hardwareBackPress', () => { finish(); return true; });
    return () => back.remove();
  }, [run, finish]);

  const value = useMemo(() => ({ run, begin, finish, advance, next, allows, register, getTarget }), [run, begin, finish, advance, next, allows, register, getTarget]);
  return (
    <Context.Provider value={value}>
      <PracticeStoreBoundary value={state ? { ...state, ready: true, viewDate, setViewDate, dispatch } : null}>
        {children}
      </PracticeStoreBoundary>
    </Context.Provider>
  );
}
