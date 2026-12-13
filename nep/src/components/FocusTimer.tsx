import { router } from 'expo-router';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Animated, StyleSheet, View, useWindowDimensions } from 'react-native';
import Reanimated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EASE_OUT, TIMING, haptic, layoutAnim } from '@/lib/motion';
import { useViewport } from '@/lib/responsive';
import { R, makeStyles, useTheme } from '@/lib/theme';
import { nowMinutes, todayKey } from '@/lib/time';
import { useStore } from '@/store';
import type { Task } from '@/store/types';

import { Icon } from './Icon';
import { createBubbleDrag, settleBubble, type BubbleSide } from './bubbleDrag';
import { useToastSpace } from './Feedback';
import { useTour } from './tour/session';
import { Press, Txt } from './ui';

type Session = { id: string; date: string; endAt: number | null; paused: number; total: number };
type DockPosition = { side: BubbleSide; y?: number };
type Focus = {
  session: Session | null;
  dockPosition: DockPosition;
  setDockPosition: (position: DockPosition) => void;
  /** Begins (or resumes) the countdown and, unless `open` is false, shows it full screen. */
  start: (task: Task, date: string, open?: boolean) => void;
  toggle: () => void;
  addFive: () => void;
  stop: () => void;
};

const FocusContext = createContext<Focus | null>(null);
const remaining = (session: Session, now: number) => session.endAt === null ? session.paused : Math.max(0, session.endAt - now);

export function focusClock(ms: number): string {
  const total = Math.ceil(Math.max(0, ms) / 1000);
  const minutes = Math.floor(total / 60);
  const seconds = String(total % 60).padStart(2, '0');
  return minutes >= 60 ? `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}:${seconds}` : `${String(minutes).padStart(2, '0')}:${seconds}`;
}

export function FocusProvider({ children }: { children: ReactNode }) {
  const { tasks } = useStore();
  const tour = useTour();
  const [stored, setSession] = useState<Session | null>(null);
  const [dockPosition, setDockPosition] = useState<DockPosition>({ side: 'right' });
  const session = !tour?.run && stored && tasks.some((task) => task.id === stored.id) ? stored : null;
  const endAt = session?.endAt;
  useEffect(() => {
    if (endAt == null) return;
    const timer = setTimeout(() => {
      haptic.success();
      setSession((current) => current?.endAt === endAt ? { ...current, endAt: null, paused: 0 } : current);
    }, Math.max(0, endAt - Date.now()));
    return () => clearTimeout(timer);
  }, [endAt]);

  const value = useMemo<Focus>(() => ({
    session,
    dockPosition,
    setDockPosition,
    start(task, date, open = true) {
      // The tour only rehearses: it must not leave the screen it is pointing at.
      if (open && !tour?.run) router.push({ pathname: '/focus', params: { id: task.id, date } });
      if (task.start === null || task.duration <= 0) return;
      const now = new Date();
      const minute = nowMinutes();
      const end = task.start + task.duration;
      const total = task.duration * 60_000;
      const left = date === todayKey() && minute >= task.start && minute < end
        ? (end - minute) * 60_000 - now.getSeconds() * 1000 : total;
      setSession((current) => current?.id === task.id && current.date === date
        ? current : { id: task.id, date, total, endAt: now.getTime() + left, paused: left });
    },
    stop: () => setSession(null),
    toggle() {
      const now = Date.now();
      setSession((current) => {
        if (!current) return null;
        const left = remaining(current, now);
        if (!left) return current;
        return current.endAt === null ? { ...current, endAt: now + left } : { ...current, endAt: null, paused: left };
      });
    },
    addFive() {
      const now = Date.now();
      setSession((current) => {
        if (!current) return null;
        const left = remaining(current, now);
        const next = left + 300_000;
        return { ...current, paused: next, total: Math.max(current.total, next), endAt: current.endAt !== null || !left ? now + next : null };
      });
    },
  }), [session, dockPosition, tour?.run]);
  return <FocusContext.Provider value={value}>{children}</FocusContext.Provider>;
}

export function useFocusTimer() {
  const focus = useContext(FocusContext);
  if (!focus) throw new Error('FocusProvider is required');
  return focus;
}

export function useFocusRemaining(session: Session | null) {
  const [now, setNow] = useState(Date.now);
  const endAt = session?.endAt;
  useEffect(() => {
    if (endAt == null) return;
    const interval = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(interval);
  }, [endAt]);
  return session ? Math.min(session.total, remaining(session, now)) : 0;
}

export function FocusDock({ insideTabs = false }: { insideTabs?: boolean }) {
  const focus = useFocusTimer();
  const { tasks } = useStore();
  const session = focus.session;
  const task = tasks.find((item) => item.id === session?.id);
  const left = useFocusRemaining(session);
  if (!session || !task) return null;
  return <DraggableFocusDock task={task} session={session} left={left} insideTabs={insideTabs} />;
}

function DraggableFocusDock({ task, session, left, insideTabs }: { task: Task; session: Session; left: number; insideTabs: boolean }) {
  const { dockPosition, setDockPosition, toggle } = useFocusTimer();
  const insets = useSafeAreaInsets();
  const { tabBarH } = useViewport(insideTabs);
  const window = useWindowDimensions();
  const [frame, setFrame] = useState<{ width: number; height: number } | null>(null);
  const toastSpace = useToastSpace();
  const theme = useTheme();
  const st = useSt();
  const minX = insets.left + 12;
  const minY = insets.top + 12;
  const availableWidth = (frame?.width ?? window.width) - minX - insets.right - 12;
  const dockWidth = Math.max(0, Math.min(196, availableWidth));
  const maxX = minX + Math.max(0, availableWidth - dockWidth);
  const maxY = Math.max(minY, (frame?.height ?? window.height) - insets.bottom - tabBarH - toastSpace - 62);
  const [pos] = useState(() => new Animated.ValueXY({
    x: dockPosition.side === 'right' ? maxX : minX,
    y: Math.max(minY, Math.min(maxY, dockPosition.y ?? maxY)),
  }));
  const open = useCallback(() => router.push({ pathname: '/focus', params: { id: task.id, date: session.date } }), [session.date, task.id]);
  const savePosition = useCallback((side: BubbleSide, y: number) => setDockPosition({ side, y }), [setDockPosition]);
  const drag = useMemo(
    () => createBubbleDrag(pos, minX, maxX, minY, maxY, open, savePosition),
    [pos, minX, maxX, minY, maxY, open, savePosition],
  );

  useEffect(() => {
    const y = Math.max(minY, Math.min(maxY, dockPosition.y ?? maxY));
    settleBubble(pos, minX, maxX, y, y, dockPosition.side);
  }, [pos, minX, maxX, minY, maxY, dockPosition]);

  return (
    <Reanimated.View entering={layoutAnim(FadeInDown.duration(TIMING.base.duration).easing(EASE_OUT))} style={st.layer} pointerEvents="box-none" onLayout={(event) => {
      const { width, height } = event.nativeEvent.layout;
      setFrame((current) => current?.width === width && current.height === height ? current : { width, height });
    }}>
      <Animated.View {...drag.handlers} style={[st.dock, { width: dockWidth, transform: pos.getTranslateTransform() }]}>
        <Press style={st.open} accessibilityRole="button" accessibilityLabel="Mở chế độ tập trung" onPress={drag.press}>
          <Icon name="timer" size={19} color={theme.accentText} />
          <View style={{ flexShrink: 1 }}>
            <Txt v="mono" color={theme.text}>{focusClock(left)}</Txt>
            <Txt v="caption" numberOfLines={1}>{!left ? 'Hết giờ' : session.endAt === null ? 'Đang tạm dừng' : task.title}</Txt>
          </View>
        </Press>
        {!!left && <Press style={st.toggle} accessibilityRole="button" accessibilityLabel={session.endAt === null ? 'Tiếp tục đếm giờ' : 'Tạm dừng đếm giờ'}
          onPress={() => { if (drag.canPress()) toggle(); }}>
          <Icon name={session.endAt === null ? 'play' : 'pause'} size={20} color={theme.text} />
        </Press>}
      </Animated.View>
    </Reanimated.View>
  );
}

const useSt = makeStyles((t) => ({
  layer: { ...StyleSheet.absoluteFill, zIndex: 10 },
  dock: { position: 'absolute', top: 0, left: 0, elevation: 6, flexDirection: 'row', alignItems: 'center', backgroundColor: t.raised, borderRadius: R.control, boxShadow: '0 3px 16px #0003' },
  open: { flex: 1, flexDirection: 'row', alignItems: 'center', minHeight: 52, minWidth: 0, gap: 8, paddingHorizontal: 10 },
  toggle: { width: 48, minHeight: 52, alignItems: 'center', justifyContent: 'center' },
}));
